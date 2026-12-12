// =================================================================
// 13. COMPARADOR DE HORARIOS
// =================================================================
// No implementa NADA nuevo a nivel de motor: reutiliza tal cual el mismo
// backtracking del Generador (generarCombinaciones), la misma detección de
// choques (choca), el mismo filtro de restricciones/veto (respetaRestricciones,
// vía window.prefsGeneradorGlobal), la misma consulta de cupos en vivo
// (consultarCuposEnVivo, con su propio modal de "falta la carrera" incluido
// gratis) y el mismo componente visual de tarjeta (armarTarjetaHorario /
// cuerpoTarjeta / abrirSelectorMaestro), así que "Cambiar" maestro también
// funciona igual dentro de una opción del Comparador.
//
// Lo único nuevo aquí es: parsear la lista de NRC de otra persona, decidir
// cuáles ya no cumplen el mínimo de cupos, armar los "grupos" (fijo vs. pool
// de alternativas) para alimentar generarCombinaciones(), y puntuar/ordenar
// las combinaciones resultantes según qué tan parecidas son al horario
// original.
// =================================================================

/**
 * Acepta TXT pegado, lista manual o NRC separados por comas: separa por
 * saltos de línea, comas, punto y coma o espacios. Valida 4-6 dígitos,
 * quita duplicados y trunca a 10 (límite real del SIIAU).
 */
function parsearNrcsComparador(textoPlano) {
    const tokens = (textoPlano || '')
        .split(/[\n\r,;]+|\s+/)
        .map(t => t.trim())
        .filter(t => t.length > 0);

    const vistos = new Set();
    const nrcs = [];
    const descartados = [];

    tokens.forEach(t => {
        if (!/^\d{4,6}$/.test(t)) { descartados.push(t); return; }
        if (vistos.has(t)) return;
        vistos.add(t);
        nrcs.push(t);
    });

    const truncado = nrcs.length > 10;
    return { nrcs: truncado ? nrcs.slice(0, 10) : nrcs, descartados, truncado };
}

/** Cuenta huecos "largos" (> 2h) y minutos muertos totales de un horario. Regla de Prioridad 3. */
function analizarHuecos(nrcs) {
    const porDia = { L: [], M: [], I: [], J: [], V: [], S: [] };
    nrcs.forEach(nrc => {
        ofertaAcademica[nrc].horarios.forEach(h => {
            if (h.inicio === '00:00' || h.inicio === '0:00') return;
            porDia[h.dia].push({ ini: convertirHoraAMinutos(h.inicio), fin: convertirHoraAMinutos(h.fin) });
        });
    });

    let huecosLargos = 0;
    let minutosMuertosTotal = 0;

    Object.values(porDia).forEach(clases => {
        clases.sort((a, b) => a.ini - b.ini);
        for (let i = 0; i < clases.length - 1; i++) {
            const gap = clases[i + 1].ini - clases[i].fin;
            if (gap > 0) {
                minutosMuertosTotal += gap;
                if (gap > 120) huecosLargos++; // más de 2 horas
            }
        }
    });

    return { huecosLargos, minutosMuertosTotal };
}

/** Suma de cupos disponibles conocidos para un conjunto de NRC (Prioridad 4, desempate). */
function totalCuposDisponibles(nrcs, mapaCupos) {
    return nrcs.reduce((acc, nrc) => acc + ((mapaCupos[nrc] && mapaCupos[nrc].disponibles) || 0), 0);
}

/**
 * Puntúa una combinación candidata frente al horario original, en el orden
 * de prioridades pedido:
 *  1) Menos cambios, mejor (peso dominante).
 *  2) Igual horario que el original = implícito en "menos cambios" (cada
 *     cambio ya es, por definición, una diferencia).
 *  3) Menos huecos largos / menos tiempo muerto total.
 *  4) Desempate: más cupos disponibles en total.
 */
function puntuarCombinacion(nrcsCombo, nrcsOriginales, mapaCupos) {
    const cambios = nrcsCombo.filter((nrc, i) => nrc !== nrcsOriginales[i]).length;
    const { huecosLargos, minutosMuertosTotal } = analizarHuecos(nrcsCombo);
    const cupos = totalCuposDisponibles(nrcsCombo, mapaCupos);

    const score = 1000
        - (cambios * 100)
        - (huecosLargos * 15)
        - (minutosMuertosTotal / 10)
        + (cupos * 0.05);

    return { score, cambios, huecosLargos, minutosMuertosTotal };
}

/** Preferencias a usar: reutiliza las del Generador si ya se configuraron; si no, sin restricciones. */
function obtenerPreferenciasParaComparador() {
    return window.prefsGeneradorGlobal || { type: 'global', turno: 'mixto', limites: {}, vetados: [], favoritos: [] };
}

async function ejecutarComparador() {
    if (!window.cardState) window.cardState = {};
    window.generadorCancelado = false; // el motor async revisa esta bandera

    if (Object.keys(ofertaAcademica).length === 0) {
        showToast('Primero extrae la oferta académica en la pestaña "Armador de Horarios" (botón "Extraer Oferta").', 'error');
        return;
    }

    const texto = document.getElementById('comparadorInputNrcs').value;
    const { nrcs, descartados, truncado } = parsearNrcsComparador(texto);

    if (nrcs.length === 0) {
        showToast('No se encontró ningún NRC válido (se esperan 4 a 6 dígitos, uno por línea o separados por comas).', 'error');
        return;
    }
    if (truncado) showToast('Se detectaron más de 10 NRC; el SIIAU solo permite 10, así que solo se usarán los primeros 10.', 'info');
    if (descartados.length > 0) console.warn('[Comparador] Líneas ignoradas (no parecen NRC válidos):', descartados);

    const minCupos = parseInt(document.getElementById('comparadorMinCupos').value) || 1;

    // cuerpoTarjeta() (reutilizada del Generador) lee window.prefsGeneradorGlobal
    // directo, así que hay que garantizar que exista ANTES de renderizar
    // cualquier tarjeta -- incluso si el usuario nunca corrió el Generador.
    const prefs = obtenerPreferenciasParaComparador();
    window.prefsGeneradorGlobal = prefs;

    // El modal de "Cambiar maestro" (reutilizado de la tarjeta) lee estos dos
    // controles del Generador para saber si debe pedir cupos en vivo y con qué
    // mínimo. El Comparador SIEMPRE trabaja con cupos en vivo, así que los
    // sincronizamos para que, si el usuario usa "Cambiar" dentro de una
    // tarjeta del Comparador, se comporte con el mismo mínimo que acaba de pedir aquí.
    const chkCuposGenerador = document.getElementById('chkCuposEnVivo');
    const minCuposGenerador = document.getElementById('minCuposVal');
    if (chkCuposGenerador) chkCuposGenerador.checked = true;
    if (minCuposGenerador) minCuposGenerador.value = minCupos;

    const btn = document.getElementById('btnComparar');
    const contenedor = document.getElementById('resultadosComparador');
    if (btn) { btn.disabled = true; btn.innerHTML = 'Verificando disponibilidad...'; }
    contenedor.innerHTML = '';

    const nrcsEnOferta = nrcs.filter(n => ofertaAcademica[n]);
    const nrcsNoEncontrados = nrcs.filter(n => !ofertaAcademica[n]);

    if (nrcsEnOferta.length === 0) {
        contenedor.innerHTML = `<div class="locked-screen"><h3>Ningún NRC coincide</h3><p>Ninguno de esos NRC aparece en la oferta académica que ya descargaste. Revisa que el ciclo/centro/carrera en "Armador de Horarios" sean los correctos.</p></div>`;
        if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
        return;
    }

    let mapaCupos;
    try {
        mapaCupos = await consultarCuposEnVivo(nrcsEnOferta);
    } catch (e) {
        contenedor.innerHTML = `<div class="locked-screen"><h3>Error al consultar cupos</h3><p>No se pudo conectar con el backend del SIIAU. Intenta de nuevo.</p></div>`;
        if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
        return;
    }

    // --- Diagnóstico inicial: quién falla y por qué ---
    const fallas = nrcsEnOferta
        .filter(nrc => ((mapaCupos[nrc] && mapaCupos[nrc].disponibles) || 0) < minCupos)
        .map(nrc => ({
            nrc,
            materia: ofertaAcademica[nrc].materia,
            disponibles: (mapaCupos[nrc] && mapaCupos[nrc].disponibles) || 0,
            necesarios: minCupos
        }));

    // --- Caso ideal: todo cumple y no hay NRC ausentes de la oferta ---
    if (fallas.length === 0 && nrcsNoEncontrados.length === 0) {
        renderizarComparadorIdentico(nrcs, mapaCupos, minCupos);
        if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
        return;
    }

    if (btn) btn.innerHTML = 'Buscando alternativas...';

    const nrcsConsiderados = nrcsEnOferta; // los que sí están en la oferta descargada
    const mapaOriginalPorGrupo = [];
    const esReemplazable = [];
    const gruposMaterias = [];
    const universoExtraCupos = new Set();

    nrcsConsiderados.forEach(nrcOriginal => {
        mapaOriginalPorGrupo.push(nrcOriginal);
        const dis = (mapaCupos[nrcOriginal] && mapaCupos[nrcOriginal].disponibles) || 0;

        if (dis >= minCupos) {
            gruposMaterias.push([nrcOriginal]);
            esReemplazable.push(false);
            return;
        }

        const clave = ofertaAcademica[nrcOriginal].clave;
        const pool = Object.keys(ofertaAcademica)
            .filter(k => k !== nrcOriginal && ofertaAcademica[k].clave === clave)
            .filter(k => respetaRestricciones(ofertaAcademica[k], prefs));

        pool.forEach(k => universoExtraCupos.add(k));
        gruposMaterias.push(pool);
        esReemplazable.push(true);
    });

    // Una sola consulta en vivo (en lote) para todo el universo de posibles
    // reemplazos, en vez de una llamada por candidato.
    if (universoExtraCupos.size > 0) {
        try {
            const extra = await consultarCuposEnVivo(Array.from(universoExtraCupos));
            Object.assign(mapaCupos, extra);
        } catch (e) {
            console.warn('[Comparador] No se pudieron verificar cupos de las alternativas; se listarán sin garantía de cupo.');
        }

        gruposMaterias.forEach((grupo, i) => {
            if (!esReemplazable[i]) return;
            gruposMaterias[i] = grupo.filter(k => ((mapaCupos[k] && mapaCupos[k].disponibles) || 0) >= minCupos);
        });
    }

    // Materias sin NINGUNA alternativa válida (vetada, chocaría siempre, o
    // sin cupo): no hay forma de armar un horario completo, hay que avisar
    // exactamente cuál es el cuello de botella.
    const sinSolucion = [];
    gruposMaterias.forEach((grupo, i) => {
        if (esReemplazable[i] && grupo.length === 0) {
            const nrcOriginal = mapaOriginalPorGrupo[i];
            sinSolucion.push({
                nrc: nrcOriginal,
                materia: ofertaAcademica[nrcOriginal].materia,
                disponibles: (mapaCupos[nrcOriginal] && mapaCupos[nrcOriginal].disponibles) || 0,
                necesarios: minCupos
            });
        }
    });

    if (sinSolucion.length > 0) {
        renderizarComparadorSinSolucion(sinSolucion, nrcsNoEncontrados);
        if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
        return;
    }

    if (btn) btn.innerHTML = 'Optimizando combinaciones...';

    // MISMO motor que el Generador de Horarios (generarCombinaciones), solo
    // que aquí casi todos los "grupos" traen un único NRC fijo (las materias
    // que sí cumplen) y solo las que fallan traen un pool de alternativas.
    const combos = await generarCombinaciones(gruposMaterias, prefs);

    if (combos.length === 0) {
        renderizarComparadorSinCombinacion(fallas, nrcsNoEncontrados);
        if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
        return;
    }

    const puntuados = combos.map(c => {
        const { score, cambios } = puntuarCombinacion(c.nrcs, mapaOriginalPorGrupo, mapaCupos);
        return { nrcs: c.nrcs, score, cambios };
    });

    puntuados.sort((a, b) => b.score - a.score || a.cambios - b.cambios);

    const top = puntuados.slice(0, 5);
    renderizarComparadorOpciones(top, mapaOriginalPorGrupo, mapaCupos, nrcsNoEncontrados, minCupos);

    if (btn) { btn.disabled = false; btn.innerHTML = 'Comparar Horario'; }
}

// --- Render: caso ideal (nada que cambiar) ---

function renderizarComparadorIdentico(nrcsOriginales, mapaCupos, minCupos) {
    const contenedor = document.getElementById('resultadosComparador');
    contenedor.innerHTML = `
        <div class="locked-screen is-ok">
            <h3>${pxIcon('check')} Puedes registrar exactamente este horario</h3>
            <p>Los ${nrcsOriginales.length} NRC cumplen con el mínimo de ${minCupos} cupo(s) que pediste.</p>
        </div>
        <div style="margin-top:24px;">${armarTarjetaHorario(nrcsOriginales, 0, 'CMP', mapaCupos)}</div>`;
}

// --- Render: hay una o más materias sin ninguna alternativa viable ---

function renderizarComparadorSinSolucion(sinSolucion, nrcsNoEncontrados) {
    const contenedor = document.getElementById('resultadosComparador');
    let html = `<div class="locked-screen">
        <h3>No se pudo armar ninguna alternativa completa</h3>
        <p>Al menos una materia no tiene ningún grupo disponible que cumpla tus cupos, tus vetos y tus horarios permitidos a la vez:</p>
        <ul style="list-style:none; padding:0; margin:16px 0 0;">`;

    sinSolucion.forEach(f => {
        html += `<li class="fallo">
            <div><span class="nrc">NRC ${f.nrc}</span> · <strong>${f.materia}</strong></div>
            <small>Cupos: ${f.disponibles} · Necesarios: ${f.necesarios}</small>
            <small class="motivo">Motivo: no cumple el mínimo solicitado, y ningún otro grupo de esa materia cumple tus restricciones (veto/turno) con cupo suficiente.</small>
        </li>`;
    });

    html += '</ul></div>';
    html += avisoNoEncontrados(nrcsNoEncontrados);
    contenedor.innerHTML = html;
}

// --- Render: había pools válidos por materia pero ninguna combinación conjunta funcionó (chocan entre sí) ---

function renderizarComparadorSinCombinacion(fallas, nrcsNoEncontrados) {
    const contenedor = document.getElementById('resultadosComparador');
    let html = `<div class="locked-screen">
        <h3>Sin combinaciones posibles</h3>
        <p>Hay alternativas para las materias con problema de cupo, pero todas terminan chocando con el resto del horario.</p>
    </div>`;
    html += avisoNoEncontrados(nrcsNoEncontrados);
    contenedor.innerHTML = html;
}

function avisoNoEncontrados(nrcsNoEncontrados) {
    if (!nrcsNoEncontrados || nrcsNoEncontrados.length === 0) return '';
    return `<div class="aviso">
        ${pxIcon('warn')} Estos NRC no aparecen en la oferta académica que ya descargaste, así que no se pudieron evaluar: ${nrcsNoEncontrados.join(', ')}.
    </div>`;
}

// --- Render: ranking de opciones (caso con cambios) ---

function renderizarComparadorOpciones(top, nrcsOriginales, mapaCupos, nrcsNoEncontrados, minCupos) {
    const contenedor = document.getElementById('resultadosComparador');
    const totalMaterias = nrcsOriginales.length;

    let html = `<p class="hint">No puedes registrar el horario exacto, pero encontramos ${top.length} alternativa(s) parecida(s), de la más a la menos parecida:</p>`;
    html += avisoNoEncontrados(nrcsNoEncontrados);

    top.forEach((opcion, idx) => {
        const similitud = Math.round(((totalMaterias - opcion.cambios) / totalMaterias) * 100);

        const cambios = opcion.nrcs
            .map((nrcNuevo, i) => ({ nrcOriginal: nrcsOriginales[i], nrcNuevo }))
            .filter(c => c.nrcOriginal !== c.nrcNuevo);

        let htmlCambios = '';
        if (cambios.length > 0) {
            htmlCambios = '<div>' + cambios.map(c => {
                const original = ofertaAcademica[c.nrcOriginal];
                const nuevo = ofertaAcademica[c.nrcNuevo];
                const disOriginal = (mapaCupos[c.nrcOriginal] && mapaCupos[c.nrcOriginal].disponibles) || 0;
                return `<div class="cambio">
                    <strong>${original.materia}</strong><br>
                    Reemplaza <span class="viejo">NRC ${c.nrcOriginal}</span> (${original.profesor || 'Por definir'}) por <span class="nuevo">NRC ${c.nrcNuevo}</span> (${nuevo.profesor || 'Por definir'})<br>
                    <small>Motivo: el NRC original ya solo tiene ${disOriginal} cupo(s) (necesitas ${minCupos}); el nuevo sí cumple.</small>
                </div>`;
            }).join('') + '</div>';
        }

        html += `<div class="comparador-opcion">
            <div class="opcion-head">
                <h3 style="margin:0;">Opción ${idx + 1} <span class="pct">· ${similitud}% similar</span></h3>
                <span class="chip">${cambios.length} cambio${cambios.length === 1 ? '' : 's'}</span>
            </div>
            ${htmlCambios}
            ${armarTarjetaHorario(opcion.nrcs, idx, 'CMP', mapaCupos)}
        </div>`;
    });

    contenedor.innerHTML = html;
}
// =================================================================
// COMPARTIR HORARIO CON COMPAÑEROS (solo consulta)
// =================================================================
// Lee el horario de un compañero por su código de 9 dígitos (el mismo
// del respaldo en la nube) y muestra su horario COMPLETO (rejilla
// semanal + todas sus clases) marcando cuáles comparten. El horario
// del compañero vive SOLO en variables locales de estas funciones:
// nunca se aplica sobre `materias` ni `horarioActual` (no se llama a
// aplicarDatosRespaldo, guardarDatos ni guardarHorario).
//
// Lo que se compara es el horario que cada uno cursa este ciclo:
// `horarioActual` (lista de NRC del SIIAU, la misma que renderiza la
// página de Horario), NO la malla (`materias`). Los nombres, días y
// horas de cada NRC salen de la oferta local (ofertaAcademica); si un
// NRC del compañero no está en tu oferta descargada, se muestra solo
// el NRC con un aviso.
// =================================================================

/**
 * Función pura: compara dos horarios (listas de NRC).
 * `resolver(nrc)` devuelve la entrada de la oferta ({clave, materia,
 * horarios}) o null si no está en la oferta local.
 * Devuelve { mismoNrc: [nrc], mismaClave: [{clave, materia, miNrc, suNrc}], total }.
 */
function compararHorarios(misNrcs, susNrcs, resolver) {
    const mios = Array.from(new Set((misNrcs || []).map(String)));
    const suyos = Array.from(new Set((susNrcs || []).map(String)));
    const setMios = new Set(mios);
    const mismoNrc = [];
    const restoSuyos = [];
    suyos.forEach(function (nrc) {
        if (setMios.has(nrc)) mismoNrc.push(nrc);
        else restoSuyos.push(nrc);
    });
    // Misma clave, distinto NRC (misma materia, otro grupo).
    const clavesMias = {};
    mios.forEach(function (nrc) {
        const c = resolver(nrc);
        if (c && c.clave && !clavesMias[c.clave]) clavesMias[c.clave] = nrc;
    });
    const mismaClave = [];
    restoSuyos.forEach(function (nrc) {
        const c = resolver(nrc);
        if (c && c.clave && clavesMias[c.clave]) {
            mismaClave.push({ clave: c.clave, materia: c.materia || c.clave, miNrc: clavesMias[c.clave], suNrc: nrc });
        }
    });
    return { mismoNrc: mismoNrc, mismaClave: mismaClave, total: mismoNrc.length };
}

/** Info de un NRC desde la oferta local, o solo el NRC si no está descargada. */
function infoNrcCompartir(nrc) {
    const c = (typeof ofertaAcademica !== 'undefined') ? ofertaAcademica[nrc] : null;
    if (!c) return { nrc: nrc, clave: null, materia: null, profesor: null, horarios: [] };
    return { nrc: nrc, clave: c.clave || null, materia: c.materia || null, profesor: c.profesor || null, horarios: Array.isArray(c.horarios) ? c.horarios : [] };
}

/** "Lun 07:00-09:00, Mié 07:00-09:00" a partir de horarios [{dia, inicio, fin}]. */
function formatearHorariosCompartir(horarios) {
    const partes = [];
    (horarios || []).forEach(function (h) {
        if (!h || h.inicio === '00:00' || h.inicio === '0:00') return;
        const idx = DIAS_LETRA.indexOf(h.dia);
        const dia = idx !== -1 ? DIAS_NOMBRE[idx].slice(0, 3) : h.dia;
        partes.push(dia + ' ' + h.inicio + '-' + h.fin);
    });
    return partes.join(', ');
}

/** Escapa un nombre/apodo para meterlo en el HTML sin romper nada. */
function escaparHtmlCompartir(texto) {
    return String(texto || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

/** Rellena el bloque "Comparte tu horario" con mi código (o el aviso si no
    hay) y refresca la lista de quienes me compartieron su horario. Se llama
    cada vez que se abre el Comparador (03-navegacion.js). */
function actualizarBloqueCompartir() {
    const codigoEl = document.getElementById('miCodigoCompartir');
    if (!codigoEl) return; // el parcial del Comparador aún no está en el DOM
    const codigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    const ayuda = document.getElementById('ayudaCodigoCompartir');
    const inputDestino = document.getElementById('inputCodigoDestino');
    const inputNombre = document.getElementById('inputMiNombre');
    const btnEnviar = document.getElementById('btnCompartirApp');
    if (codigo) {
        codigoEl.textContent = codigo;
        if (ayuda) ayuda.hidden = true;
        if (inputDestino) inputDestino.disabled = false;
        if (inputNombre) {
            inputNombre.disabled = false;
            if (!inputNombre.value) {
                // El nombre puesto al iniciar sesión sale por default.
                try { inputNombre.value = (typeof obtenerNombrePropio === 'function') ? (obtenerNombrePropio() || '') : (localStorage.getItem('nombre_qci') || ''); } catch (e) {}
            }
        }
        if (btnEnviar) btnEnviar.disabled = false;
    } else {
        codigoEl.textContent = 'Sin código configurado';
        if (ayuda) ayuda.hidden = false;
        if (inputDestino) inputDestino.disabled = true;
        if (inputNombre) inputNombre.disabled = true;
        if (btnEnviar) btnEnviar.disabled = true;
    }
    cargarCompartidosRecibidos();
}

/** Comparte mi horario con un compañero dentro de la app: se registra en
    el servidor con mi nombre para que el compañero sepa de quién es. */
async function compartirHorarioEnApp() {
    const miCodigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    if (!miCodigo) { showToast('Primero configura tu código en Registro (respaldo en la nube).', 'error'); return; }
    const inputDestino = document.getElementById('inputCodigoDestino');
    const inputNombre = document.getElementById('inputMiNombre');
    const destino = inputDestino ? inputDestino.value.trim() : '';
    const nombre = inputNombre ? inputNombre.value.trim() : '';
    const regex = (typeof REGEX_CODIGO_RESPALDO !== 'undefined') ? REGEX_CODIGO_RESPALDO : /^\d{9}$/;
    if (!regex.test(destino)) { showToast('El código de tu compañero son 9 dígitos exactos.', 'error'); return; }
    if (destino === miCodigo) { showToast('Ese es tu propio código. Escribe el de tu compañero.', 'error'); return; }
    if (!nombre) { showToast('Escribe tu nombre o apodo para que tu compañero sepa de quién es.', 'error'); return; }
    let respuesta;
    try {
        respuesta = await fetch(API_BASE_URL + '/api/compartir', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ de: miCodigo, para: destino, nombre: nombre })
        });
    } catch (e) {
        showToast('No se pudo conectar con el servidor. Revisa tu conexión.', 'error');
        return;
    }
    if (!respuesta.ok) {
        let msg = 'No se pudo compartir. Inténtalo de nuevo.';
        try { const d = await respuesta.json(); if (d && d.error) msg = d.error; } catch (e) {}
        showToast(msg, 'error');
        return;
    }
    if (typeof guardarNombrePropio === 'function') guardarNombrePropio(nombre);
    else { try { localStorage.setItem('nombre_qci', nombre); } catch (e) {} }
    if (inputDestino) inputDestino.value = '';
    showToast('Tu horario se compartió en la app. Tu compañero lo verá en su Comparador.', 'ok');
}

/** Lista de quienes me compartieron su horario: cada uno es un botón que
    ejecuta la comparación con su código. Se refresca al abrir el Comparador. */
let _compartidosRecibidos = [];
async function cargarCompartidosRecibidos() {
    const cont = document.getElementById('listaCompartidos');
    if (!cont) return;
    const miCodigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    if (!miCodigo) {
        _compartidosRecibidos = [];
        cont.innerHTML = '<p class="hint">Configura tu código en Registro (respaldo en la nube) para que tus compañeros puedan compartirte su horario.</p>';
        return;
    }
    cont.innerHTML = '<p class="hint">Buscando quién te compartió su horario…</p>';
    let lista;
    try {
        const respuesta = await fetch(API_BASE_URL + '/api/compartir/' + miCodigo);
        if (!respuesta.ok) throw new Error('Error en el servidor');
        lista = await respuesta.json();
    } catch (e) {
        cont.innerHTML = '<div class="fallo">No se pudo cargar la lista. Revisa tu conexión e inténtalo de nuevo.</div>';
        return;
    }
    if (!Array.isArray(lista) || lista.length === 0) {
        _compartidosRecibidos = [];
        cont.innerHTML = '<p class="hint">Nadie te ha compartido su horario todavía.</p>';
        return;
    }
    _compartidosRecibidos = lista;
    let html = '';
    lista.forEach(function (c) {
        const fecha = c.actualizadoEn ? new Date(c.actualizadoEn).toLocaleDateString() : null;
        // Solo se pasa el código: el nombre se resuelve en
        // ejecutarComparacionCompañero desde _compartidosRecibidos.
        html += '<button class="btn-submit btn-block" style="margin-bottom: 8px; text-align: left;" onclick="ejecutarComparacionCompañero(\'' + c.de + '\')">'
            + escaparHtmlCompartir(c.nombre) + ' · ' + escaparHtmlCompartir(c.de)
            + (fecha ? ' <small>· ' + fecha + '</small>' : '')
            + '</button>';
    });
    cont.innerHTML = html;
}

/** Apodos locales: nombre que YO le pongo a un código que busco a mano.
    Solo viven en este equipo (localStorage 'apodos_qci'). */
function leerApodosCompañeros() {
    try { return JSON.parse(localStorage.getItem('apodos_qci') || '{}') || {}; } catch (e) { return {}; }
}
function guardarApodoCompañero(codigo, apodo) {
    const apodos = leerApodosCompañeros();
    if (apodo) apodos[codigo] = apodo;
    else delete apodos[codigo];
    try { localStorage.setItem('apodos_qci', JSON.stringify(apodos)); } catch (e) {}
}

/** Compara mi horario con el del código dado (o el del input). Solo lectura. */
async function ejecutarComparacionCompañero(codigoForzado, nombreForzado) {
    const cont = document.getElementById('resultadosCompartir');
    const input = document.getElementById('inputCodigoCompañero');
    const codigo = String(codigoForzado || (input ? input.value : '') || '').trim();
    const regex = (typeof REGEX_CODIGO_RESPALDO !== 'undefined') ? REGEX_CODIGO_RESPALDO : /^\d{9}$/;
    if (!regex.test(codigo)) {
        showToast('El código son 9 dígitos exactos.', 'error');
        if (cont) cont.innerHTML = '<div class="fallo">Escribe el código de 9 dígitos de tu compañero.</div>';
        return;
    }
    const miCodigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    if (miCodigo && codigo === miCodigo) {
        if (cont) cont.innerHTML = '<div class="fallo">Ese es tu propio código. Pídele el suyo a tu compañero para comparar.</div>';
        return;
    }
    // Nombre a mostrar en el resultado: el que pasó quien llamó, el nombre
    // que el compañero puso al compartir, o el apodo que yo le puse a mano.
    // El apodo del input solo se guarda en búsqueda manual: si el código
    // vino forzado (compartido recibido o enlace), el input se ignora para
    // no pegarle un apodo viejo a otro código.
    const inputApodo = document.getElementById('inputApodoCompañero');
    const apodoEscrito = (!codigoForzado && inputApodo) ? inputApodo.value.trim() : '';
    if (apodoEscrito) guardarApodoCompañero(codigo, apodoEscrito);
    let nombreMostrar = nombreForzado || null;
    if (!nombreMostrar) {
        const recibido = _compartidosRecibidos.find(function (c) { return c.de === codigo; });
        if (recibido) nombreMostrar = recibido.nombre;
    }
    if (!nombreMostrar) nombreMostrar = leerApodosCompañeros()[codigo] || null;
    // Ya no se exige tener horario propio: se puede ver el horario
    // completo del compañero aunque el mío esté vacío (comparten 0).
    if (typeof descargarRespaldoPorCodigo !== 'function') {
        showToast('No se pudo cargar el respaldo del compañero.', 'error');
        return;
    }
    if (cont) cont.innerHTML = '<p class="hint">Buscando el horario de tu compañero…</p>';
    let res;
    try {
        res = await descargarRespaldoPorCodigo(codigo);
    } catch (e) {
        showToast('No se pudo conectar con el servidor. Revisa tu conexión.', 'error');
        if (cont) cont.innerHTML = '<div class="fallo">No se pudo conectar con el servidor. Inténtalo de nuevo.</div>';
        return;
    }
    if (!res.encontrado) {
        if (cont) cont.innerHTML = '<div class="fallo">No existe ningún respaldo con ese código. Revisa los 9 dígitos y que tu compañero ya haya guardado su respaldo en la nube.</div>';
        return;
    }
    // SOLO LECTURA: el horario del compañero queda en esta variable local.
    // Nunca se asigna a `horarioActual` ni a `materias`.
    const horarioCompañero = Array.isArray(res.datos.horarioActual) ? res.datos.horarioActual.map(String) : [];
    if (horarioCompañero.length === 0) {
        if (cont) cont.innerHTML = '<div class="fallo">Tu compañero tiene respaldo, pero su horario está vacío este ciclo.</div>';
        return;
    }
    const ofertaVacia = Object.keys(ofertaAcademica || {}).length === 0;
    const r = compararHorarios(horarioActual, horarioCompañero, infoNrcCompartir);
    renderizarComparacionCompañero(r, res.datos, ofertaVacia, nombreMostrar);
}

function renderizarComparacionCompañero(r, datos, ofertaVacia, nombreMostrar) {
    const cont = document.getElementById('resultadosCompartir');
    if (!cont) return;
    let html = '';
    const fecha = datos.actualizadoEn ? new Date(datos.actualizadoEn).toLocaleDateString() : null;
    // TODAS las clases del compañero, no solo las que comparten.
    const susNrcs = Array.from(new Set((Array.isArray(datos.horarioActual) ? datos.horarioActual : []).map(String)));
    const setJuntos = new Set(r.mismoNrc);
    const otroGrupo = {};
    r.mismaClave.forEach(function (c) { otroGrupo[c.suNrc] = true; });

    html += '<h3 style="margin-bottom:4px;">Comparten ' + r.total + ' clase' + (r.total === 1 ? '' : 's') + ' juntos</h3>';
    if (nombreMostrar) {
        html += '<p class="hint">Horario de ' + escaparHtmlCompartir(nombreMostrar) + (fecha ? ' · actualizado el ' + fecha : '') + '.</p>';
    } else if (fecha) {
        html += '<p class="hint">Horario de tu compañero actualizado el ' + fecha + '.</p>';
    }

    // Su horario completo: rejilla semanal (solo NRC que sí están en la
    // oferta local; dibujarMiniCalendario no tolera NRC desconocidos) y
    // la lista de todas sus clases, marcando las que cursan juntos.
    html += '<h4 style="margin:14px 0 8px;">Su horario completo (' + susNrcs.length + ' clase' + (susNrcs.length === 1 ? '' : 's') + ')</h4>';
    const enOferta = susNrcs.filter(function (nrc) { return !!infoNrcCompartir(nrc).materia; });
    if (!ofertaVacia && enOferta.length > 0 && typeof dibujarMiniCalendario === 'function') {
        html += '<div class="mini-cal">' + dibujarMiniCalendario(enOferta) + '</div>';
    }
    susNrcs.forEach(function (nrc) {
        const info = infoNrcCompartir(nrc);
        const nombre = info.materia || ('NRC ' + nrc);
        const horas = formatearHorariosCompartir(info.horarios);
        let marca = '';
        if (setJuntos.has(nrc)) marca = ' <span class="nuevo">· juntos</span>';
        else if (otroGrupo[nrc]) marca = ' <small>· misma materia, otro grupo</small>';
        html += '<div class="cambio"><strong>' + escaparHtmlCompartir(nombre) + '</strong>' + marca + '<br>'
            + 'NRC ' + nrc
            + (info.clave ? ' · ' + escaparHtmlCompartir(info.clave) : '')
            + (info.profesor ? ' · ' + escaparHtmlCompartir(info.profesor) : '')
            + (horas ? '<br><small>' + horas + '</small>' : '')
            + '</div>';
    });

    if (r.mismaClave.length > 0) {
        html += '<h4 style="margin:14px 0 8px;">Misma materia, otro grupo</h4>';
        r.mismaClave.forEach(function (c) {
            html += '<div class="cambio"><strong>' + escaparHtmlCompartir(c.materia) + '</strong><br>'
                + 'Tú: NRC ' + c.miNrc + ' · Tu compañero: NRC ' + c.suNrc + '</div>';
        });
    }
    if (r.total === 0 && r.mismaClave.length === 0) {
        html += '<p class="hint">No comparten clases este ciclo.</p>';
    }
    if (ofertaVacia) {
        html += '<p class="hint">Sin la oferta descargada solo se ven los NRC. Descarga la oferta en Armador de Horarios para ver nombres, días y horas.</p>';
    } else if (enOferta.length < susNrcs.length) {
        html += '<p class="hint">Algunos NRC de tu compañero no están en la oferta que descargaste, por eso se ven sin nombre y no salen en la rejilla.</p>';
    }
    cont.innerHTML = html;
}

/** Si la URL trae ?ver=CODIGO (enlace compartido), abre el Comparador y compara solo. */
function abrirEnlaceCompartido() {
    let codigo = null;
    try { codigo = new URLSearchParams(location.search).get('ver'); } catch (e) { codigo = null; }
    if (!codigo || !/^\d{9}$/.test(codigo)) return;
    if (typeof cambiarPagina === 'function') cambiarPagina('comparador-page');
    const input = document.getElementById('inputCodigoCompañero');
    if (input) input.value = codigo;
    ejecutarComparacionCompañero(codigo);
}
