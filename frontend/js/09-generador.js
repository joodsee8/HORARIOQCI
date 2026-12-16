// =================================================================
// 9. CEREBRO DEL GENERADOR DE HORARIOS (Dual Intelligence)
// =================================================================
function toggleGeneradorUI() {
    const chk = document.getElementById('chkTurnoUnico').checked;
    document.getElementById('turnoFijoContainer').style.display = chk ? 'block' : 'none';
    document.getElementById('turnoDiasContainer').style.display = chk ? 'none' : 'block';
    
    const panel = document.getElementById('panelDiasAvanzado');
    if(panel && panel.innerHTML.trim() === '') {
        let horas = '';
        for(let i=7; i<=21; i++) { let h = i<10?`0${i}`:i; horas+=`<option value="${h}:00">${h}:00</option>`; }
        ['L', 'M', 'I', 'J', 'V', 'S'].forEach(letra => {
            panel.innerHTML += `
            <div class="dia-row">
                <strong class="dia-letra">${letra}</strong>
                <label class="chk dia-desc">
                    <input type="checkbox" id="desc-${letra}" title="Descanso" onchange="document.getElementById('ini-${letra}').disabled=this.checked; document.getElementById('fin-${letra}').disabled=this.checked;">
                    <span>Descanso</span>
                </label>
                <div class="dia-horas">
                    <select id="ini-${letra}" aria-label="Entrada">${horas}</select>
                    <span>a</span>
                    <select id="fin-${letra}" aria-label="Salida"><option value="21:55">21:55</option>${horas}</select>
                </div>
            </div>`;
        });
    }
}

async function cargarSemestreGenerador() {
    const sem = parseInt(document.getElementById('selSemestreGenerador').value);
    if(isNaN(sem)) { showToast("Selecciona un semestre válido de la lista.", 'error'); return; }
    if(Object.keys(ofertaAcademica).length === 0) { showToast("Primero descarga la oferta académica en la pestaña Horarios.", 'error'); return; }
    const matSemestre = materias.filter(m => m.semestre === sem && m.estado !== 'aprobada' && m.estado !== 'convalidada' && !NRC_ESPECIALES.includes(m.nrc));
    if(matSemestre.length === 0) { showToast(`No hay materias pendientes por cursar en el semestre ${sem}.`, 'info'); return; }
    
    let agregadas = 0; let noEncontradas = []; let omitidasOptativas = [];
    // Antes: forEach + prompt() nativo. Ahora for...of + inputArcade
    // (await por optativa); cancelar equivale a dejarla vacía, o sea
    // omitirla, igual que antes.
    for (const m of matSemestre) {
        const claveMateria = m.nrcOriginal || m.nrc;
        const infoOptativa = obtenerInfoOptativa(claveMateria);

        if (infoOptativa) {
            // Es un espacio de optativa (OAINQU, etc.), no una clave real del SIIAU:
            // preguntamos cuál optativa concreta va a cursar. Opcional: si no
            // escribe nada, esa materia simplemente no entra a este generado.
            const claveReal = await inputArcade({ titulo: 'Optativa', mensaje: `"${m.nombre}" es una optativa (${infoOptativa.nombre}). Escribe la CLAVE real de la materia que vas a cursar, tal como aparece en la oferta del SIIAU (ej. I5828). Déjalo vacío para omitirla por ahora.`, placeholder: 'I5828', maxLength: 10, textoConfirmar: 'Agregar', textoCancelar: 'Omitir' });
            if (!claveReal || !claveReal.trim()) { omitidasOptativas.push(m.nombre); continue; }

            const claveRealLimpia = claveReal.trim().toUpperCase();
            const existeEnOferta = Object.values(ofertaAcademica).some(o => o.clave === claveRealLimpia);
            if (!existeEnOferta) { noEncontradas.push(`${m.nombre} (la clave "${claveRealLimpia}" no está en la oferta que descargaste)`); continue; }

            if (!cursosGenerador.find(c => c.clave === claveRealLimpia)) {
                cursosGenerador.push({ clave: claveRealLimpia, nombre: `${m.nombre} · ${claveRealLimpia}` });
                agregadas++;
            }
            continue;
        }

        let existeEnOferta = Object.values(ofertaAcademica).some(o => o.clave === claveMateria);
        if(existeEnOferta) {
            if(!cursosGenerador.find(c => c.clave === claveMateria)) { cursosGenerador.push({ clave: claveMateria, nombre: m.nombre }); agregadas++; }
        } else { noEncontradas.push(m.nombre); }
    }

    renderizarListaGenerador(); actualizarListaMaestros();
    if (omitidasOptativas.length > 0 || noEncontradas.length > 0) { showToast('Se agregaron ' + agregadas + ' materias.' + (omitidasOptativas.length > 0 ? ' Optativas omitidas (sin clave capturada): ' + omitidasOptativas.join(', ') : '') + (noEncontradas.length > 0 ? ' Ignoradas (no se ofertaron): ' + noEncontradas.join(', ') : ''), 'info'); } else if (agregadas > 0) { showToast('Se agregaron ' + agregadas + ' materias del semestre ' + sem + '.', 'ok'); }
}

function agregarCursoGenerador(val) {
    if(!val) return;
    let clave = val.split(' - ')[0].trim().toUpperCase(); let nombreMateria = "";
    for(let nrc in ofertaAcademica) { if(ofertaAcademica[nrc].clave === clave) { nombreMateria = ofertaAcademica[nrc].materia; break; } }
    if(!nombreMateria) { showToast("La materia no se encuentra en la oferta actual.", 'error'); return; }
    if(cursosGenerador.find(c => c.clave === clave)) { showToast("Ya agregaste esta materia.", 'info'); return; }
    cursosGenerador.push({ clave: clave, nombre: nombreMateria });
    document.getElementById('buscadorGenerador').value = ''; renderizarListaGenerador(); actualizarListaMaestros();
}

function eliminarCursoGenerador(clave) {
    cursosGenerador = cursosGenerador.filter(c => c.clave !== clave);
    renderizarListaGenerador(); actualizarListaMaestros();
}

function renderizarListaGenerador() {
    const ul = document.getElementById('listaCursosGenerador'); ul.innerHTML = '';
    if(cursosGenerador.length === 0) { ul.innerHTML = '<span class="vacio">No hay materias seleccionadas.</span>'; }
    cursosGenerador.forEach(c => { ul.innerHTML += `<li><span><strong class="clave">${c.clave}</strong> - ${c.nombre}</span> <button class="btn-eliminar btn-icon-only" aria-label="Quitar materia" onclick="eliminarCursoGenerador('${c.clave}')">${pxIcon('x')}</button></li>`; });
}

function actualizarListaMaestros() {
    const contenedor = document.getElementById('listaMaestrosVeto');
    if(!contenedor) return;
    if(cursosGenerador.length === 0) { contenedor.innerHTML = '<span class="vacio">Agrega materias primero para ver a los profesores...</span>'; return; }

    contenedor.innerHTML = ''; let hayProfesoresEnTotal = false;

    cursosGenerador.forEach(c => {
        let nrcs = Object.keys(ofertaAcademica).filter(k => ofertaAcademica[k].clave === c.clave);
        let profesDeLaMateria = new Set();
        nrcs.forEach(nrc => { let prof = ofertaAcademica[nrc].profesor; if(prof && prof.trim() !== '' && prof.toLowerCase() !== 'por definir') { profesDeLaMateria.add(prof.trim()); hayProfesoresEnTotal = true; } });

        if(profesDeLaMateria.size > 0) {
            let arrProfes = Array.from(profesDeLaMateria).sort();
            let htmlProfes = '';
            arrProfes.forEach(p => {
                htmlProfes += `
                <div class="veto-profe">
                    <span title="${p}">${p}</span>
                    <div class="acc">
                        <label class="vet" title="Vetar"><input type="checkbox" class="chk-veto" value="${p}">${pxIcon('x')}</label>
                        <label class="fav" title="Favorito"><input type="checkbox" class="chk-fav" value="${p}">${pxIcon('star')}</label>
                    </div>
                </div>`;
            });

            contenedor.innerHTML += `
            <details class="veto-materia">
                <summary>${c.nombre} <small>(${arrProfes.length} profes)</small></summary>
                <div class="veto-profes">${htmlProfes}</div>
            </details>`;
        }
    });

    if(!hayProfesoresEnTotal) contenedor.innerHTML = '<span class="vacio">No hay profesores definidos.</span>';
}

function obtenerPreferencias() {
    let isGlobal = document.getElementById('chkTurnoUnico').checked;
    let vetados = []; let favoritos = [];
    document.querySelectorAll('.chk-veto:checked').forEach(chk => vetados.push(chk.value));
    document.querySelectorAll('.chk-fav:checked').forEach(chk => favoritos.push(chk.value));
    let prefs = { type: isGlobal ? 'global' : 'daily', limites: {}, vetados: vetados, favoritos: favoritos };

    if(isGlobal) {
        // Horario deseado único: entrada y salida con ±1 hora de margen.
        // `exentas` = claves que el alumno aceptó fuera de ese rango
        // (se llena en ejecutarGenerador con la alerta por materia).
        prefs.entrada = convertirHoraAMinutos(document.getElementById('horaEntradaDeseada').value);
        prefs.salida = convertirHoraAMinutos(document.getElementById('horaSalidaDeseada').value);
        prefs.exentas = [];
    }
    else {
        ['L', 'M', 'I', 'J', 'V', 'S'].forEach(letra => {
            let isDescanso = document.getElementById(`desc-${letra}`).checked;
            if(isDescanso) { prefs.limites[letra] = 'descanso'; } 
            else { prefs.limites[letra] = { min: convertirHoraAMinutos(document.getElementById(`ini-${letra}`).value), max: convertirHoraAMinutos(document.getElementById(`fin-${letra}`).value) }; }
        });
    }
    return prefs;
}

function respetaRestricciones(curso, prefs) {
    if(prefs.vetados && prefs.vetados.length > 0 && curso.profesor) { if(prefs.vetados.includes(curso.profesor.trim())) return false; }
    for(let h of curso.horarios) {
        let ini = convertirHoraAMinutos(h.inicio); let fin = convertirHoraAMinutos(h.fin);
        if(prefs.type === 'global') {
            // Ventana deseada con ±1 hora de margen. Las materias exentas
            // (aceptadas fuera de rango en la alerta) no se filtran por hora.
            // prefs.turno === 'mixto' es el default viejo del Comparador:
            // sin restricción de hora.
            if(prefs.turno !== 'mixto' && !(prefs.exentas && prefs.exentas.includes(curso.clave))) {
                if(ini < prefs.entrada - 60 || fin > prefs.salida + 60) return false;
            }
        } else {
            let restDia = prefs.limites[h.dia];
            if(!restDia || restDia === 'descanso') return false; 
            if(ini < restDia.min || fin > restDia.max) return false;
        }
    }
    return true;
}

function tieneMasDe7HorasSeguidas(nrcs) {
    let horarioPorDia = { 'L': [], 'M': [], 'I': [], 'J': [], 'V': [], 'S': [] };
    nrcs.forEach(nrc => { ofertaAcademica[nrc].horarios.forEach(h => { if(h.inicio !== "00:00" && h.inicio !== "0:00") horarioPorDia[h.dia].push({ ini: convertirHoraAMinutos(h.inicio), fin: convertirHoraAMinutos(h.fin) }); }); });

    for(let dia in horarioPorDia) {
        let clases = horarioPorDia[dia].sort((a,b) => a.ini - b.ini);
        if(clases.length === 0) continue;
        let bloqueInicio = clases[0].ini; let bloqueFin = clases[0].fin;
        for(let i = 1; i < clases.length; i++) {
            let c = clases[i];
            if(c.ini - bloqueFin <= 30) { bloqueFin = Math.max(bloqueFin, c.fin); } 
            else {
                if(bloqueFin - bloqueInicio > 420) return true; 
                bloqueInicio = c.ini; bloqueFin = c.fin;
            }
        }
        if(bloqueFin - bloqueInicio > 420) return true;
    }
    return false;
}

function calcularPuntajeFavoritos(nrcs, favoritos) {
    let count = 0; nrcs.forEach(nrc => { let prof = ofertaAcademica[nrc].profesor; if(prof && favoritos.includes(prof.trim())) count++; });
    return count;
}

// Motor de backtracking: arma todas las combinaciones posibles de un NRC por
// grupo (un grupo = un arreglo de NRC candidatos para una misma "posición" del
// horario), descartando choques de horario y respetando la regla de "no más
// de 7 horas seguidas" (salvo turno mixto). Es EL MISMO motor que usa el
// Generador de Horarios; el Comparador de Horarios lo reutiliza tal cual,
// simplemente armando sus propios `gruposMaterias` (con un solo NRC fijo para
// las materias que sí cumplen, y un pool de alternativas para las que no).
async function generarCombinaciones(gruposMaterias, prefs, { limite = 1500, onProgress } = {}) {
    const resultados = [];
    // La regla de "no más de 7 horas seguidas" no aplica si el alumno
    // pidió una ventana amplia (10+ horas entre entrada y salida
    // deseadas): él mismo aceptó días largos. Antes esto era el turno
    // "mixto", que ya no existe como opción.
    const esMixto = (prefs.type === 'global' && (prefs.turno === 'mixto' || (prefs.salida - prefs.entrada) >= 600));
    let nodos = 0;
    if (typeof onProgress === 'function') onProgress({ resultados: 0, nodos: 0, limite: limite });

    async function backtrack(index, horarioTemp) {
        if (window.generadorCancelado) return;
        if (resultados.length >= limite) return;
        if (index === gruposMaterias.length) {
            const masDe7h = tieneMasDe7HorasSeguidas(horarioTemp);
            if (masDe7h && !esMixto) return;
            resultados.push({ nrcs: [...horarioTemp], masDe7h });
            return;
        }
        for (const nrc of gruposMaterias[index]) {
            if (window.generadorCancelado) return;
            if (!choca(ofertaAcademica[nrc], horarioTemp)) {
                horarioTemp.push(nrc);
                await backtrack(index + 1, horarioTemp);
                horarioTemp.pop();
            }
            nodos++;
            if (nodos % 200 === 0) {
                if (typeof onProgress === 'function') onProgress({ resultados: resultados.length, nodos: nodos, limite: limite });
                await new Promise(function (res) { setTimeout(res, 0); });
            }
        }
    }

    await backtrack(0, []);
    if (typeof onProgress === 'function') onProgress({ resultados: resultados.length, nodos: nodos, limite: limite });
    // El arreglo sigue siendo un arreglo (length, map, forEach intactos);
    // la bandera viaja como propiedad para que ejecutarGenerador y el
    // Comparador sepan si la búsqueda se canceló o llegó al límite.
    resultados.cancelado = !!window.generadorCancelado;
    return resultados;
}

function choca(cursoNuevo, listaNrcsActual) {
    for(let hN of cursoNuevo.horarios) {
        if(hN.inicio === "00:00" || hN.inicio === "0:00") continue; 
        let sN = convertirHoraAMinutos(hN.inicio); let eN = convertirHoraAMinutos(hN.fin);
        for(let nrcG of listaNrcsActual) {
            let cursoG = ofertaAcademica[nrcG];
            for(let hG of cursoG.horarios) {
                if(hG.inicio === "00:00" || hG.inicio === "0:00") continue;
                if(hN.dia === hG.dia) { let sG = convertirHoraAMinutos(hG.inicio); let eG = convertirHoraAMinutos(hG.fin); if(sN < eG && eN > sG) return true; }
            }
        }
    }
    return false;
}

async function ejecutarGenerador() {
    if(Object.keys(ofertaAcademica).length === 0) { showToast("Sube primero la oferta académica en la pestaña Horarios.", 'error'); return; }
    if(cursosGenerador.length === 0) { showToast("Agrega al menos una materia.", 'error'); return; }

    const btn = document.getElementById('btnEjecutarGen');
    const restaurarBoton = function () { if(btn) { btn.innerHTML = 'Generar Opciones'; btn.disabled = false; } };
    window.generadorCancelado = false;
    if(btn) { btn.innerHTML = 'Filtrando maestros y horarios...'; btn.disabled = true; }
    mostrarProgresoGenerador(5, 'Filtrando maestros y horarios…');

    let prefs = obtenerPreferencias(); let gruposMaterias = []; let errorFaltaOferta = false;

    if (prefs.type === 'global' && prefs.salida <= prefs.entrada) {
        restaurarBoton(); ocultarProgresoGenerador();
        showToast('Tu salida deseada debe ser después de tu entrada deseada.', 'error');
        return;
    }

    const fmtHora = function (min) { const h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; };
    const omitidasFueraDeHorario = [];
    const cursosEnGenerado = []; // paralelo a gruposMaterias (sin las omitidas)

    for (const c of cursosGenerador) {
        let nrcsDisponibles = Object.keys(ofertaAcademica).filter(k => ofertaAcademica[k].clave === c.clave);
        let nrcsFiltrados = nrcsDisponibles.filter(nrc => respetaRestricciones(ofertaAcademica[nrc], prefs));

        if (nrcsFiltrados.length === 0 && prefs.type === 'global') {
            // ¿Hay grupos si solo se quita el filtro de hora (veto sigue)?
            // Si sí, la materia no encaja en el horario deseado: se le
            // pregunta al alumno si la agrega fuera de rango o la deja
            // fuera de este generado.
            const sinFiltroHora = nrcsDisponibles.filter(nrc => {
                const curso = ofertaAcademica[nrc];
                return !(prefs.vetados.length > 0 && curso.profesor && prefs.vetados.includes(curso.profesor.trim()));
            });
            if (sinFiltroHora.length > 0) {
                const agregarla = await confirmArcade({
                    titulo: 'Fuera de tu horario deseado',
                    mensaje: '"' + c.nombre + '" no tiene ningún grupo entre las ' + fmtHora(prefs.entrada - 60) + ' y las ' + fmtHora(prefs.salida + 60) + ' (tu horario deseado ' + fmtHora(prefs.entrada) + ' a ' + fmtHora(prefs.salida) + ' con ±1 hora de margen). ¿La agrego de todos modos fuera de ese rango, o la dejo fuera de este generado?',
                    textoConfirmar: 'Agregarla',
                    textoCancelar: 'Dejarla fuera'
                });
                if (agregarla) {
                    prefs.exentas.push(c.clave);
                    nrcsFiltrados = sinFiltroHora;
                } else {
                    omitidasFueraDeHorario.push(c.nombre);
                    continue;
                }
            }
        }

        if(nrcsFiltrados.length === 0) { errorFaltaOferta = c.nombre; }
        gruposMaterias.push(nrcsFiltrados);
        cursosEnGenerado.push(c);
    }

    if (gruposMaterias.length === 0) {
        restaurarBoton(); ocultarProgresoGenerador();
        showToast('Dejaste fuera todas las materias. Ajusta tu horario deseado o agrégalas fuera de rango.', 'error');
        return;
    }
    if (omitidasFueraDeHorario.length > 0) {
        showToast('Fuera de este generado (sin grupos en tu horario): ' + omitidasFueraDeHorario.join(', '), 'info');
    }

    if(errorFaltaOferta) {
        restaurarBoton(); ocultarProgresoGenerador();
        showToast('Imposible agendar "' + errorFaltaOferta + '": todos sus profes están vetados o no encajan en tus horas.', 'error');
        return;
    }

    const chkCupos = document.getElementById('chkCuposEnVivo');
    if (chkCupos && chkCupos.checked) {
        if(btn) btn.innerHTML = 'Consultando SIIAU en vivo...';
        mostrarProgresoGenerador(25, 'Consultando cupos en vivo (SIIAU)…');
        let minCupos = parseInt(document.getElementById('minCuposVal').value) || 1;
        let nrcsAProbar = gruposMaterias.flat();

        try {
            const dictCupos = await consultarCuposEnVivo(nrcsAProbar);

            for (let i = 0; i < gruposMaterias.length; i++) {
                gruposMaterias[i] = gruposMaterias[i].filter(nrc => ((dictCupos[nrc] && dictCupos[nrc].disponibles) || 0) >= minCupos);
                if (gruposMaterias[i].length === 0) {
                    restaurarBoton(); ocultarProgresoGenerador();
                    showToast('Sin cupo: "' + cursosEnGenerado[i].nombre + '". Ningún grupo disponible tiene ' + minCupos + ' cupo(s) en este momento.', 'error');
                    return;
                }
            }
        } catch (error) {
            restaurarBoton(); ocultarProgresoGenerador();
            showToast("Error al conectar con el backend para checar cupos. Revisa tu terminal.", 'error');
            return;
        }
    }

    if(btn) btn.innerHTML = 'Armando combinaciones…';
    mostrarProgresoGenerador(45, 'Armando combinaciones…');

    todosLosResultados = await generarCombinaciones(gruposMaterias, prefs, {
        onProgress: function (info) {
            const pct = 45 + Math.min(50, Math.round((info.resultados / 1500) * 50));
            mostrarProgresoGenerador(pct, 'Buscando combinaciones… ' + info.resultados + ' encontradas');
        }
    });

    if (window.generadorCancelado || todosLosResultados.cancelado) {
        restaurarBoton(); ocultarProgresoGenerador();
        showToast('Generación cancelada. Se conservan los resultados anteriores.', 'info');
        return;
    }

    window.prefsGeneradorGlobal = prefs;
    let poolEfi = []; let poolFav = [];

    todosLosResultados.forEach(res => {
        if (!res.masDe7h) { poolEfi.push(res.nrcs); }
        poolFav.push(res.nrcs);
    });

    window.resultadosEfi = poolEfi.sort((a, b) => calcularPuntajeHorario(b) - calcularPuntajeHorario(a));

    if (prefs.favoritos.length > 0) {
        window.resultadosFav = poolFav.sort((a, b) => {
            let fA = calcularPuntajeFavoritos(a, prefs.favoritos); let fB = calcularPuntajeFavoritos(b, prefs.favoritos);
            if(fB !== fA) return fB - fA; return calcularPuntajeHorario(b) - calcularPuntajeHorario(a);
        });
        let topFavStrings = window.resultadosFav.slice(0, 30).map(arr => arr.join(','));
        window.resultadosEfi = window.resultadosEfi.filter(arr => !topFavStrings.includes(arr.join(',')));
    } else { window.resultadosFav = []; }

    // Copias originales: los filtros reordenan/refiltran sin volver a generar.
    window.resultadosFavOriginal = [...window.resultadosFav];
    window.resultadosEfiOriginal = [...window.resultadosEfi];

    resultadosMostrados = 0;
    window.cardState = {};
    document.getElementById('resultadosGenerador').innerHTML = '';
    if (typeof aplicarFiltrosGenerador === 'function') { aplicarFiltrosGenerador(); } else { mostrarMasResultados(); }
    if (typeof renderizarFijados === 'function') renderizarFijados();
    mostrarProgresoGenerador(100, '¡Listo! ' + todosLosResultados.length + ' combinaciones encontradas.');
    setTimeout(ocultarProgresoGenerador, 900);
    restaurarBoton();
    const total = window.resultadosFav.length + window.resultadosEfi.length;
    if (total > 0) showToast('Se encontraron ' + total + ' opciones de horario.', 'ok');
    else showToast('No se encontró ninguna combinación sin choques.', 'info');
}

function calcularPuntajeHorario(nrcs) {
    let score = 0; let diasOcupados = new Set(); let gapsTotales = 0;
    let horarioPorDia = { 'L': [], 'M': [], 'I': [], 'J': [], 'V': [], 'S': [] };
    nrcs.forEach(nrc => { ofertaAcademica[nrc].horarios.forEach(h => { if(h.inicio !== "00:00" && h.inicio !== "0:00") { diasOcupados.add(h.dia); horarioPorDia[h.dia].push({ ini: convertirHoraAMinutos(h.inicio), fin: convertirHoraAMinutos(h.fin) }); } }); });

    // Prioridad: MENOS HUECOS primero (1 punto por minuto de hueco).
    // Ahorrar un día vale 45 min de huecos y el sábado libre 90: un
    // horario de 5 días sin huecos le gana a uno de 4 días con 3 h de
    // huecos, pero uno de 4 días con solo 30 min de hueco sigue arriba.
    // (Antes un día valía 100 y cada hora de hueco restaba 20, o sea
    // que ahorrar un día compensaba hasta 5 h de huecos: al revés.)
    score += (6 - diasOcupados.size) * 45;
    if(!diasOcupados.has('S')) score += 90;

    for(let dia in horarioPorDia) {
        let clases = horarioPorDia[dia].sort((x, y) => x.ini - y.ini);
        for(let i = 0; i < clases.length - 1; i++) { let gap = clases[i+1].ini - clases[i].fin; if(gap > 0) gapsTotales += gap; }
    }
    score -= gapsTotales;
    return score;
}

function armarTarjetaHorario(res, index, tag, mapaCuposOpcional = null) {
    const uid = `${tag}-${index}`;
    window.cardState[uid] = { nrcs: [...res], index, tag, mapaCupos: mapaCuposOpcional };
    return `<div class="gen-opcion" id="card-${uid}">${cuerpoTarjeta(uid)}</div>`;
}

// Construye el contenido interno de una tarjeta a partir de su estado actual.
// Separado de armarTarjetaHorario para poder volver a dibujar SOLO esta tarjeta
// (sin tocar el resto de las opciones) cuando el usuario cambia un maestro.
function cuerpoTarjeta(uid) {
    const state = window.cardState[uid];
    const res = state.nrcs; const index = state.index; const tag = state.tag;

    let scoreEfi = Math.round(calcularPuntajeHorario(res));
    const favoritosPrefs = (window.prefsGeneradorGlobal && window.prefsGeneradorGlobal.favoritos) || [];
    let scoreFav = calcularPuntajeFavoritos(res, favoritosPrefs);
    const desglose = (typeof desgloseHorario === 'function') ? desgloseHorario(res) : null;

    let htmlList = '<ul class="opcion-lista">';
    res.forEach((nrc, posicion) => {
        let m = ofertaAcademica[nrc]; let hrs = m.horarios.map(h => `${h.dia} ${h.inicio}-${h.fin}`).join(' | ');
        let esFav = favoritosPrefs.includes((m.profesor || '').trim()) ? pxIcon('star') + ' ' : '';

        // Si esta tarjeta trae un mapa de cupos (lo arma el Comparador de Horarios),
        // mostramos el badge; el Generador normal no lo pasa, así que no cambia su vista.
        let badgeCupos = '';
        if (state.mapaCupos && state.mapaCupos[nrc]) {
            const dis = state.mapaCupos[nrc].disponibles;
            badgeCupos = ` · <span class="${dis > 0 ? 'cupo-ok' : 'cupo-no'}">${dis} cupo(s)</span>`;
        }

        htmlList += `<li>
            <div class="opcion-fila">
                <div>
                    <strong>${m.materia}</strong><br>
                    <span class="nrc">NRC: ${nrc}</span> | Prof: <span class="prof">${esFav}${m.profesor || 'Por definir'}</span>${badgeCupos}
                    <i>${hrs}</i>
                </div>
                <button type="button" class="btn-blue btn-sm" onclick="abrirSelectorMaestro('${uid}', ${posicion}, '${m.clave}')">${pxIcon('swap')} Cambiar</button>
            </div>
        </li>`;
    });
    htmlList += '</ul>';

    let jsonArr = JSON.stringify(res);
    return `<div class="opcion-head">
            <h4>Opción #${index + 1} <small>(${tag})</small></h4>
            <div class="opcion-acciones">
                <button type="button" class="btn-blue btn-sm" title="Exportar NRC a TXT (para el Registrador)" onclick='descargarTxtDeNrcs(${jsonArr}, "NRC_opcion${index + 1}.txt")'>${pxIcon('download')} TXT</button>
                <button class="btn-green btn-sm" onclick='aplicarHorarioGenerado(${jsonArr})'>Aplicar</button>
                <button type="button" class="btn-sm btn-fijar ${typeof esHorarioFijado === 'function' && esHorarioFijado(res) ? 'fijado' : ''}" onclick='toggleHorarioFijado(${jsonArr}, "${uid}")'>${pxIcon('star')} ${typeof esHorarioFijado === 'function' && esHorarioFijado(res) ? 'Fijado' : 'Fijar'}</button>
            </div>
        </div>
        <div class="opcion-score"><span class="fav">${pxIcon('star')} Favoritos: ${scoreFav}</span><span class="efi">${pxIcon('bolt')} Eficiencia: ${scoreEfi}</span></div>
        ${desglose ? `<div class="opcion-desglose"><strong>${desglose.diasOcupados} días</strong> · Huecos: ${desglose.huecosMin} min · Primera: ${desglose.primera} · Última: ${desglose.ultima}</div>` : ''}
        <div class="mini-cal">${dibujarMiniCalendario(res)}</div>${htmlList}`;
}

// Vuelve a dibujar SOLO la tarjeta indicada, tomando su estado actualizado.
function renderizarTarjeta(uid) {
    const el = document.getElementById(`card-${uid}`);
    if (el) el.innerHTML = cuerpoTarjeta(uid);
}

function mostrarMasResultados() {
    const container = document.getElementById('resultadosGenerador');
    const cargarMasBtn = document.getElementById('contenedorCargarMas');
    
    if(window.resultadosFav.length === 0 && window.resultadosEfi.length === 0) {
        container.innerHTML = `<div class="locked-screen"><h3>Sin combinaciones</h3><p>Las materias chocan entre sí, no hay cupos o rompieron la regla de las 7 horas seguidas.</p></div>`;
        cargarMasBtn.style.display = 'none'; return;
    }

    if(resultadosMostrados === 0) {
        let htmlBase = '';
        if(window.resultadosFav.length > 0) { htmlBase += `<details class="semestre-block" id="detallesFav" open><summary class="semestre-summary sum-fav"><span class="sem-title">${pxIcon('star')} Favoritos (prioridad alta)</span></summary><div id="gridFav" class="gen-resultados-grid"></div></details>`; }
        if(window.resultadosEfi.length > 0) { htmlBase += `<details class="semestre-block" id="detallesEfi" open><summary class="semestre-summary sum-efi"><span class="sem-title">${pxIcon('bolt')} Eficiencia (anti-huecos)</span></summary><div id="gridEfi" class="gen-resultados-grid"></div></details>`; }
        container.innerHTML = htmlBase;
    }

    let limite = resultadosMostrados + 6; 
    const gridFav = document.getElementById('gridFav'); const gridEfi = document.getElementById('gridEfi');

    for(let i = resultadosMostrados; i < limite; i++) {
        if(gridFav && i < window.resultadosFav.length) { gridFav.innerHTML += armarTarjetaHorario(window.resultadosFav[i], i, 'FAV'); }
        if(gridEfi && i < window.resultadosEfi.length) { gridEfi.innerHTML += armarTarjetaHorario(window.resultadosEfi[i], i, 'EFI'); }
    }

    resultadosMostrados = limite;
    cargarMasBtn.style.display = (resultadosMostrados >= window.resultadosFav.length && resultadosMostrados >= window.resultadosEfi.length) ? 'none' : 'block';
}

function dibujarMiniCalendario(arregloNrcs) {
    const dias = ['L', 'M', 'I', 'J', 'V', 'S']; let html = `<div></div>`; 
    dias.forEach((d, idx) => html += `<div class="mini-header" style="grid-row:1; grid-column:${idx+2};">${d}</div>`);
    for(let i = 7; i <= 21; i++) {
        let row = i - 5; html += `<div class="mini-hora" style="grid-row:${row}; grid-column:1;">${i}</div>`;
        for(let j=0; j<6; j++) { html += `<div class="mini-celda" style="grid-row:${row}; grid-column:${j+2};"></div>`; }
    }
    
    const paletaColores = ['#ff5d64', '#ff9140', '#ffd23f', '#6fdc6e', '#4fd6c9', '#5aaaff', '#ab8cff', '#ff7cc8', '#c7e35a'];
    let colorMap = {}; let colorIndex = 0;

    arregloNrcs.forEach(nrc => {
        let curso = ofertaAcademica[nrc];
        if(!colorMap[curso.clave]) { colorMap[curso.clave] = paletaColores[colorIndex % paletaColores.length]; colorIndex++; }
        let colorClase = colorMap[curso.clave];

        curso.horarios.forEach(h => {
            if(h.inicio === "00:00" || h.inicio === "0:00") return; 
            let diaIndex = dias.indexOf(h.dia);
            let startMin = convertirHoraAMinutos(h.inicio) - 420; let endMin = convertirHoraAMinutos(h.fin) - 420; let duracion = endMin - startMin;
            let topOffset = (startMin % 60) * (20 / 60); let altura = duracion * (20 / 60); let gridRowStart = Math.floor(startMin / 60) + 2; let gridCol = diaIndex + 2;
            let rgbaBg = hexToRgba(colorClase, 0.3); let borderLeft = `3px solid ${colorClase}`;
            let palabras = curso.materia.trim().split(/\s+/); let nombreMini = palabras[0];
            
            if (palabras.length > 1) {
                let conectores = ['DE', 'LA', 'EL', 'LOS', 'LAS', 'Y', 'EN', 'A', 'PARA', 'I', 'II', 'III']; let idx = 1;
                while (idx < palabras.length && conectores.includes(palabras[idx].toUpperCase())) idx++;
                let palabraClave = (idx < palabras.length) ? palabras[idx] : palabras[1];
                nombreMini = palabras[0].charAt(0) + '. ' + palabraClave;
            }

            html += `<div class="mini-bloque" style="grid-column:${gridCol}; grid-row:${gridRowStart} / span ${Math.ceil(duracion/60)}; --color:${colorClase}; --tint:${rgbaBg}; margin-top:${topOffset}px; height:${altura-2}px;"><span>${nombreMini}</span></div>`;
        });
    });
    return html;
}

window.aplicarHorarioGenerado = async function(arrNrcs) {
    const aplicar = await confirmArcade({ titulo: 'Aplicar horario', mensaje: '¿Reemplazar tu horario actual con esta opción?', textoConfirmar: 'Sí, aplicar', textoCancelar: 'Cancelar' });
    if(aplicar) { horarioActual = arrNrcs; guardarHorario(); cambiarPagina('horario-page'); showToast('Horario aplicado.', 'ok'); }
};

// =================================================================
// 9b. CAMBIAR MAESTRO/HORARIO DENTRO DE UNA OPCIÓN GENERADA
// =================================================================

function formatearHorariosMaestro(horarios) {
    const validos = horarios.filter(h => h.inicio !== "00:00" && h.inicio !== "0:00");
    if (validos.length === 0) return "Sin horario definido";
    return validos.map(h => `${h.dia}: ${h.inicio} - ${h.fin}`).join(' | ');
}

// Puntaje del horario completo que quedaría tras un cambio en la tarjeta:
// el mismo calcularPuntajeHorario() que ordena las tarjetas del generador
// (menos días ocupados y menos huecos = mejor). `reemplazos` es un mapa
// posición -> NRC nuevo; las posiciones sin reemplazo conservan su NRC.
function puntajeConCambios(nrcsBase, reemplazos) {
    const resultado = nrcsBase.map((nrc, i) => (reemplazos[i] !== undefined ? reemplazos[i] : nrc));
    return calcularPuntajeHorario(resultado);
}

// Abre la ventana flotante con todos los grupos/maestros disponibles para
// la materia en esa posición de la opción generada (uid = tarjeta, posicion = índice dentro del arreglo de esa opción).
async function abrirSelectorMaestro(uid, posicion, claveMateria) {
    const state = window.cardState[uid];
    if (!state) return;
    const nrcActual = state.nrcs[posicion];
    const candidatosDirectos = Object.keys(ofertaAcademica).filter(k => ofertaAcademica[k].clave === claveMateria);

    cerrarModalMaestro();
    const overlay = document.createElement('div');
    overlay.id = 'modalCambiarMaestroOverlay';
    overlay.className = 'modal-overlay sheet';
    overlay.onclick = (e) => { if (e.target === overlay) cerrarModalMaestro(); };

    overlay.innerHTML = `
        <div class="modal">
            <div class="modal-head">
                <h3>Elegir maestro / horario</h3>
                <button type="button" class="btn-icon-only" onclick="cerrarModalMaestro()" aria-label="Cerrar">${pxIcon('x')}</button>
            </div>
            <div id="listaMaestrosModal" class="modal-body">
                <p class="hint" style="text-align:center; padding:20px 0;">Cargando opciones...</p>
            </div>
        </div>`;
    document.body.appendChild(overlay);

    // 1) Separar candidatos directos: los que NO chocan con nada más de la opción,
    //    y los que sí chocan con alguna(s) otra(s) materia(s).
    const otrasMateriasFijas = state.nrcs.filter((_, i) => i !== posicion);
    let sinChoque = [];
    let conChoque = [];
    candidatosDirectos.forEach(nrc => {
        if (nrc === nrcActual || !choca(ofertaAcademica[nrc], otrasMateriasFijas)) sinChoque.push(nrc);
        else conChoque.push(nrc);
    });

    // 2) Para cada candidato con choque, buscar si hay forma de reacomodar la(s)
    //    materia(s) afectada(s) con otro grupo de la MISMA materia que no choque
    //    con nada (respetando el veto y las restricciones de horario del generador).
    let poolsPorConflicto = {}; // nrc -> [{ posReal, pool: [nrcsAlternativos] }]
    let universoCupos = new Set(candidatosDirectos);

    conChoque.forEach(nrc => {
        const conflictos = [];
        let posible = true;
        state.nrcs.forEach((nrcOtra, idxReal) => {
            if (idxReal === posicion) return;
            if (choca(ofertaAcademica[nrc], [nrcOtra])) {
                const clave = ofertaAcademica[nrcOtra].clave;
                const pool = Object.keys(ofertaAcademica)
                    .filter(k => k !== nrcOtra && ofertaAcademica[k].clave === clave)
                    .filter(k => respetaRestricciones(ofertaAcademica[k], window.prefsGeneradorGlobal || { vetados: [], limites: {} }));
                if (pool.length === 0) { posible = false; return; }
                pool.forEach(p => universoCupos.add(p));
                conflictos.push({ posReal: idxReal, pool });
            }
        });
        if (posible) poolsPorConflicto[nrc] = conflictos;
    });

    // 3) Si "Cupos en Vivo" está activo, consultamos TODO el universo de NRCs
    //    involucrados (directos + posibles reemplazos) en una sola llamada al backend.
    const chkCupos = document.getElementById('chkCuposEnVivo');
    const usarCuposEnVivo = !!(chkCupos && chkCupos.checked);
    const minCupos = parseInt(document.getElementById('minCuposVal')?.value) || 1;
    let mapaCupos = null;

    if (usarCuposEnVivo) {
        try {
            mapaCupos = await consultarCuposEnVivo(Array.from(universoCupos));
        } catch (e) {
            const aviso = document.getElementById('listaMaestrosModal');
            if (aviso) aviso.innerHTML = `<p class="aviso">No se pudo verificar cupos en vivo. Mostrando todas las opciones.</p>`;
        }
    }

    const contenedor = document.getElementById('listaMaestrosModal');
    if (!contenedor) return; // el modal se pudo haber cerrado mientras esperábamos

    if (mapaCupos) {
        sinChoque = sinChoque.filter(nrc => nrc === nrcActual || ((mapaCupos[nrc] && mapaCupos[nrc].disponibles) || 0) >= minCupos);
    }

    // Orden por encaje: arriba el candidato que deje mejor horario completo
    // (mismo puntaje que ordena las tarjetas del generador), no por NRC.
    sinChoque.sort((a, b) => puntajeConCambios(state.nrcs, { [posicion]: b }) - puntajeConCambios(state.nrcs, { [posicion]: a }));

    // 4) Con los cupos ya conocidos, resolver el reacomodo de cada candidato con choque
    //    (búsqueda voraz: fija el candidato nuevo + lo que no choca, y va acomodando
    //    una por una las materias en conflicto, eligiendo en cada paso el
    //    reemplazo que deje mejor horario en vez del primero que no choca).
    const favoritos = (window.prefsGeneradorGlobal && window.prefsGeneradorGlobal.favoritos) || [];
    let reacomodos = []; // { nrc, cambios: [{ posReal, nrcNuevo }] }

    conChoque.forEach(nrc => {
        if (!poolsPorConflicto[nrc]) return; // ya se descartó: ninguna alternativa posible
        if (mapaCupos && ((mapaCupos[nrc] && mapaCupos[nrc].disponibles) || 0) < minCupos) return; // el candidato mismo no tiene cupo

        const posicionesEnConflicto = poolsPorConflicto[nrc].map(c => c.posReal);
        let fijos = [nrc, ...state.nrcs.filter((_, i) => i !== posicion && !posicionesEnConflicto.includes(i))];

        const cambios = [];
        let ok = true;

        for (const conflicto of poolsPorConflicto[nrc]) {
            let opciones = conflicto.pool.filter(k => !choca(ofertaAcademica[k], fijos));
            if (mapaCupos) opciones = opciones.filter(k => ((mapaCupos[k] && mapaCupos[k].disponibles) || 0) >= minCupos);
            if (opciones.length === 0) { ok = false; break; }

            // Elegimos el reemplazo que deje mejor horario, no el primero que
            // no choca: se puntúa el horario tentativo con este reemplazo (y
            // con los NRCs originales de los conflictos que faltan por
            // resolver). Con un solo conflicto el tentativo ES el horario
            // final, así que la elección es la mejor por puntaje; con varios
            // es voraz. El profe favorito sigue mandando: entre favoritos
            // (o entre no favoritos), decide el puntaje.
            const baseReemplazos = { [posicion]: nrc };
            cambios.forEach(c => { baseReemplazos[c.posReal] = c.nrcNuevo; });
            poolsPorConflicto[nrc].forEach(c => { if (baseReemplazos[c.posReal] === undefined) baseReemplazos[c.posReal] = state.nrcs[c.posReal]; });
            let elegido = null;
            let mejorClave = -Infinity;
            opciones.forEach(op => {
                const esFav = favoritos.includes((ofertaAcademica[op].profesor || '').trim()) ? 1 : 0;
                const puntaje = puntajeConCambios(state.nrcs, Object.assign({}, baseReemplazos, { [conflicto.posReal]: op }));
                const clave = esFav * 100000 + puntaje;
                if (clave > mejorClave) { mejorClave = clave; elegido = op; }
            });
            fijos.push(elegido);
            cambios.push({ posReal: conflicto.posReal, nrcNuevo: elegido });
        }

        if (ok) reacomodos.push({ nrc, cambios });
    });

    // Orden de los reacomodos por el horario final que dejan: puntaje del
    // horario completo menos 100 por cada materia movida (como el
    // comparador: mover menos pesa más que un horario marginalmente mejor).
    reacomodos.forEach(r => {
        const reemplazos = { [posicion]: r.nrc };
        r.cambios.forEach(c => { reemplazos[c.posReal] = c.nrcNuevo; });
        r.puntaje = puntajeConCambios(state.nrcs, reemplazos) - (r.cambios.length * 100);
    });
    reacomodos.sort((a, b) => b.puntaje - a.puntaje);

    contenedor.innerHTML = construirListaModal(uid, posicion, nrcActual, sinChoque, reacomodos, mapaCupos, usarCuposEnVivo);
}

// Pinta las dos secciones del modal: sin choques primero, con reacomodo después.
function construirListaModal(uid, posicion, nrcActual, sinChoque, reacomodos, mapaCupos, usarCuposEnVivo) {
    window.reacomodosTemp = reacomodos; // se lee por índice desde aplicarReacomodo()

    let html = `<div class="modal-sec ok">${pxIcon('check')} Disponibles sin mover nada</div>`;
    if (sinChoque.length === 0) {
        html += `<p class="hint">Ninguno sin conflicto${usarCuposEnVivo ? ' (o sin cupo)' : ''}.</p>`;
    } else {
        sinChoque.forEach(nrc => {
            html += filaMaestro(nrc, nrcActual, mapaCupos, `onclick="seleccionarNuevoMaestro('${uid}', ${posicion}, '${nrc}')"`);
        });
    }

    html += `<div class="modal-sec warn">${pxIcon('swap')} Requieren reacomodar otra materia</div>`;
    if (reacomodos.length === 0) {
        html += `<p class="hint">No hay forma de reacomodar ningún otro grupo sin chocar (o sus reemplazos están vetados o sin cupo).</p>`;
    } else {
        reacomodos.forEach((r, idx) => {
            const detalleCambios = r.cambios.map(c => {
                const m = ofertaAcademica[c.nrcNuevo];
                return `<div class="cambio-detalle">→ Mueve <strong>${m.materia}</strong> a Prof: ${m.profesor || 'Por definir'} (${formatearHorariosMaestro(m.horarios)})</div>`;
            }).join('');
            html += filaMaestro(r.nrc, nrcActual, mapaCupos, `onclick="aplicarReacomodo('${uid}', ${posicion}, ${idx})"`, detalleCambios);
        });
    }

    return html;
}

// Fila reutilizable de "maestro/horario" dentro del modal.
function filaMaestro(nrc, nrcActual, mapaCupos, onclickAttr, extraHtml) {
    const curso = ofertaAcademica[nrc];
    const esActual = nrc === nrcActual;
    const dias = formatearHorariosMaestro(curso.horarios);
    let badgeCupos = '';
    if (mapaCupos && mapaCupos[nrc]) {
        const dis = mapaCupos[nrc].disponibles;
        badgeCupos = `<small class="${dis > 0 ? 'cupo-ok' : 'cupo-no'}">${dis} cupo(s) disponibles</small>`;
    }
    return `<div ${onclickAttr} class="modal-fila${esActual ? ' actual' : ''}">
        <div style="min-width:0; flex:1;">
            <strong>Maestro: ${curso.profesor || 'Por definir'}</strong>
            <small>Días: ${dias}</small>
            <small>NRC: ${nrc}</small>
            ${badgeCupos}${extraHtml || ''}
        </div>
        ${esActual ? '<span class="tag">ACTUAL</span>' : ''}
    </div>`;
}

function cerrarModalMaestro() {
    const overlay = document.getElementById('modalCambiarMaestroOverlay');
    if (overlay) overlay.remove();
}

// Reemplaza el NRC de esa materia SOLO dentro de esta opción generada (caso "sin choque"),
// y vuelve a dibujar nada más esa tarjeta.
function seleccionarNuevoMaestro(uid, posicion, nuevoNrc) {
    const state = window.cardState[uid];
    if (!state) return;
    if (state.nrcs[posicion] === nuevoNrc) { cerrarModalMaestro(); return; }

    const otrasMaterias = state.nrcs.filter((_, i) => i !== posicion);
    if (choca(ofertaAcademica[nuevoNrc], otrasMaterias)) {
        showToast('Ese horario choca con otra materia de esta misma opción. Elige otro grupo.', 'error');
        return;
    }

    state.nrcs[posicion] = nuevoNrc;
    cerrarModalMaestro();
    renderizarTarjeta(uid);
}

// Aplica un reacomodo completo: cambia el NRC elegido en "posicion" Y los NRCs
// de la(s) materia(s) que había que mover para que dejaran de chocar.
function aplicarReacomodo(uid, posicion, idx) {
    const state = window.cardState[uid];
    const reacomodo = window.reacomodosTemp && window.reacomodosTemp[idx];
    if (!state || !reacomodo) return;

    state.nrcs[posicion] = reacomodo.nrc;
    reacomodo.cambios.forEach(c => { state.nrcs[c.posReal] = c.nrcNuevo; });

    cerrarModalMaestro();
    renderizarTarjeta(uid);
}