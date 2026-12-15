// =================================================================
// 8. CONEXIÓN SIIAU Y HORARIOS MANUALES
// =================================================================
async function descargarOfertaAPI() {
    // Reintento manual del botón "Extraer oferta": si los campos están
    // vacíos usa el ciclo actual (ver 15-sesion.js), centro CUCEI y la
    // carrera activa.
    const ciclo = document.getElementById('apiCiclo').value || (typeof cicloActual === 'function' ? cicloActual() : '202620');
    const carrera = (document.getElementById('apiCarrera').value.trim().toUpperCase()) || (typeof obtenerCarreraActual === 'function' ? obtenerCarreraActual() : 'INQU');
    // Las carreras soportadas tienen centro fijo (CUCEI 'D', LIRH en CUCEA 'C'):
    // se usa ese aunque el selector traiga otro. Para una carrera escrita a
    // mano se respeta el selector.
    let centro = document.getElementById('apiCentro').value || 'D';
    if (typeof CENTRO_POR_CARRERA !== 'undefined' && CENTRO_POR_CARRERA[carrera]) {
        centro = CENTRO_POR_CARRERA[carrera];
        document.getElementById('apiCentro').value = centro;
    }
    const estado = document.getElementById('estadoOferta');

    if(!carrera) { estado.className = 'estado-msg err'; estado.innerText = "Por favor ingresa la clave de la carrera."; return; }
    estado.className = 'estado-msg warn'; estado.innerText = "Conectando al servidor y extrayendo datos del SIIAU...";

    try {
        const respuesta = await fetch(`${API_BASE_URL}/api/extraer-oferta`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ciclo, centro, carrera })
        });
        if (!respuesta.ok) throw new Error("Error en el servidor");
        const datos = await respuesta.json();
        const cantidadMaterias = Object.keys(datos).length;
        if (cantidadMaterias === 0) { estado.className = 'estado-msg err'; estado.innerText = "No se encontraron materias."; return; }

        ofertaAcademica = datos; localStorage.setItem('oferta_udeg', JSON.stringify(ofertaAcademica));
        if (typeof guardarMetaOferta === 'function') guardarMetaOferta(ciclo, centro, carrera);
        const cicloTxt = (typeof formatearCiclo === 'function') ? formatearCiclo(ciclo) : ciclo;
        estado.className = 'estado-msg ok'; estado.innerText = `¡Éxito! Se sincronizaron ${cantidadMaterias} materias en tiempo real (oferta ${cicloTxt}).`;
        showToast('Oferta ' + cicloTxt + ' sincronizada: ' + cantidadMaterias + ' materias.', 'ok');
        if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
        cargarDatalistOferta(); renderizarHorario();
    } catch (error) {
        estado.className = 'estado-msg err'; estado.innerText = "Error de conexión. Asegúrate de que el servidor (server.ts) esté corriendo.";
        showToast('Error de conexión con el servidor. Revisa que el backend esté corriendo.', 'error');
    }
}

function cargarDatalistOferta() {
    const dataList = document.getElementById('listaOferta'); 
    if(!dataList) return; // Por si el HTML no tiene el datalist aún
    
    dataList.innerHTML = ''; // Limpiamos la lista anterior
    
    // Si la oferta está vacía, no hacemos nada
    if (Object.keys(ofertaAcademica).length === 0) return;

    // Recorremos todas las materias de la oferta y las metemos al datalist
    for (let nrc in ofertaAcademica) {
        let curso = ofertaAcademica[nrc];
        let option = document.createElement('option');
        // Esto mostrará "INQU123 - Matemáticas" en la lista desplegable
        option.value = `${curso.clave} - ${curso.materia}`; 
        dataList.appendChild(option);
    }
}

function convertirHoraAMinutos(horaStr) {
    if(!horaStr.includes(':')) {
        if(horaStr.length === 4) { horaStr = horaStr.substring(0,2) + ':' + horaStr.substring(2); } 
        else if(horaStr.length === 3) { horaStr = '0' + horaStr.substring(0,1) + ':' + horaStr.substring(1); }
    }
    let partes = horaStr.split(':'); return parseInt(partes[0]) * 60 + parseInt(partes[1]);
}

function verificarConflictoHorario(nrcNuevo) {
    if(Object.keys(ofertaAcademica).length === 0) return [];
    let cursoNuevo = ofertaAcademica[nrcNuevo]; if(!cursoNuevo) return []; 
    let conflictosDetectados = [];
    horarioActual.forEach(nrcGuardado => {
        let cursoGuardado = ofertaAcademica[nrcGuardado];
        if(cursoGuardado) {
            cursoNuevo.horarios.forEach(hn => {
                cursoGuardado.horarios.forEach(hg => {
                    if(hn.dia === hg.dia) {
                        let startN = convertirHoraAMinutos(hn.inicio); let endN = convertirHoraAMinutos(hn.fin);
                        let startG = convertirHoraAMinutos(hg.inicio); let endG = convertirHoraAMinutos(hg.fin);
                        if(startN < endG && endN > startG) { if(!conflictosDetectados.includes(nrcGuardado)) conflictosDetectados.push(nrcGuardado); }
                    }
                });
            });
        }
    });
    return conflictosDetectados;
}

function reubicarMateriaInteligente(claveOriginal, nrcIgnorar) {
    if(Object.keys(ofertaAcademica).length === 0) return null;
    let candidatos = Object.keys(ofertaAcademica).filter(k => ofertaAcademica[k].clave === claveOriginal && k !== nrcIgnorar);
    for(let i = 0; i < candidatos.length; i++) {
        let candidatoNrc = candidatos[i]; let choca = false; let cursoCandidato = ofertaAcademica[candidatoNrc];
        horarioActual.forEach(hgNrc => {
            let cursoG = ofertaAcademica[hgNrc];
            if(cursoG) {
                cursoCandidato.horarios.forEach(hc => {
                    cursoG.horarios.forEach(hg => {
                        if(hc.dia === hg.dia) {
                            let sC = convertirHoraAMinutos(hc.inicio); let eC = convertirHoraAMinutos(hc.fin);
                            let sG = convertirHoraAMinutos(hg.inicio); let eG = convertirHoraAMinutos(hg.fin);
                            if(sC < eG && eC > sG) { choca = true; }
                        }
                    });
                });
            }
        });
        if(!choca) return candidatoNrc; 
    }
    return null; 
}

// --- NUEVO: consulta de cupos en vivo (misma página de búsqueda de oferta) ---
// Recibe un arreglo de NRCs (strings) y regresa un objeto:
// { "42298": { cupos: 40, disponibles: 39 }, "42295": { cupos: 20, disponibles: 20 }, ... }
async function consultarCuposEnVivo(nrcs) {
    const ciclo = document.getElementById('apiCiclo') && document.getElementById('apiCiclo').value ? document.getElementById('apiCiclo').value : (typeof cicloActual === 'function' ? cicloActual() : '202620');
    let centro = document.getElementById('apiCentro') && document.getElementById('apiCentro').value ? document.getElementById('apiCentro').value : 'D';
    let carrera = document.getElementById('apiCarrera') ? document.getElementById('apiCarrera').value.trim().toUpperCase() : '';

    // Si falta la carrera (el campo apiCarrera está vacío), en vez de tronar el
    // request directo, pedimos la carrera con una ventana flotante y seguimos
    // con la consulta en cuanto el usuario elige una.
    if (!carrera) {
        carrera = await pedirCarrera();
        const campo = document.getElementById('apiCarrera');
        if (campo) campo.value = carrera; // se queda guardado para las próximas consultas
    }
    // Centro fijo por carrera soportada (LIRH va a CUCEA 'C', no CUCEI 'D').
    if (typeof CENTRO_POR_CARRERA !== 'undefined' && CENTRO_POR_CARRERA[carrera]) {
        centro = CENTRO_POR_CARRERA[carrera];
        const campoCentro = document.getElementById('apiCentro');
        if (campoCentro) campoCentro.value = centro;
    }

    const respuesta = await fetch(`${API_BASE_URL}/api/consultar-cupos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nrcs, ciclo, centro, carrera })
    });
    if (!respuesta.ok) throw new Error("Error consultando cupos en el backend");
    return await respuesta.json();
}

// Ventana flotante para elegir la carrera cuando falta. Se resuelve con el
// id de la carrera elegida (ej. "INQU"); si el usuario la cierra sin elegir,
// rechaza la promesa (quien llamó a consultarCuposEnVivo debe manejar ese error).
const CARRERAS_DISPONIBLES = [
    { id: 'INQU', nombre: 'Ingeniería Química' },
    { id: 'INDU', nombre: 'Ingeniería Industrial' },
    { id: 'INME', nombre: 'Ingeniería Mecánica Eléctrica' },
    { id: 'LIRH', nombre: 'Lic. en Recursos Humanos (CUCEA)' }
];

function pedirCarrera() {
    return new Promise((resolve, reject) => {
        cerrarModalCarrera();

        const overlay = document.createElement('div');
        overlay.id = 'modalCarreraOverlay';
        overlay.className = 'modal-overlay';
        overlay.onclick = (e) => {
            if (e.target !== overlay) return;
            cerrarModalCarrera();
            reject(new Error('Selección de carrera cancelada'));
        };

        overlay.innerHTML = `
            <div class="modal">
                <div class="modal-head">
                    <div>
                        <h3>${pxIcon('cap')} Falta tu carrera</h3>
                        <p>Necesitamos saber tu carrera para consultar los cupos en el SIIAU.</p>
                    </div>
                </div>
                <div id="listaCarrerasModal" class="modal-body"></div>
            </div>`;
        document.body.appendChild(overlay);

        const lista = overlay.querySelector('#listaCarrerasModal');
        CARRERAS_DISPONIBLES.forEach(c => {
            const fila = document.createElement('div');
            fila.className = 'modal-fila';
            fila.innerHTML = `
                <div style="min-width:0;">
                    <strong>${c.nombre}</strong>
                    <small>Clave: ${c.id}</small>
                </div>
                <span class="go">${pxIcon('chev')}</span>`;
            fila.onclick = () => { cerrarModalCarrera(); resolve(c.id); };
            lista.appendChild(fila);
        });
    });
}

function cerrarModalCarrera() {
    const overlay = document.getElementById('modalCarreraOverlay');
    if (overlay) overlay.remove();
}

async function agregarAlHorario() {
    let nrc = document.getElementById('nrcHorario').value.trim(); if(!nrc) return;
    if(Object.keys(ofertaAcademica).length === 0) { showToast("Primero descarga la oferta académica del semestre.", 'error'); return; }
    if(!ofertaAcademica[nrc]) { showToast("Ese NRC no existe en la oferta cargada.", 'error'); return; }
    if(horarioActual.includes(nrc)) { showToast("Esta materia ya está en tu horario.", 'info'); return; }

    let conflictos = verificarConflictoHorario(nrc);
    if(conflictos.length > 0) {
        let confNombres = conflictos.map(c => ofertaAcademica[c].materia).join(", ");
        const reemplazar = await confirmArcade({ titulo: 'Choque de horario', mensaje: 'Colisión detectada con: ' + confNombres + '. ¿Reemplazar e intentar reubicar automáticamente?', textoConfirmar: 'Sí, reemplazar', textoCancelar: 'Cancelar' });
        if(reemplazar) {
            horarioActual = horarioActual.filter(x => !conflictos.includes(x)); horarioActual.push(nrc);
            conflictos.forEach(confNrc => {
                let vieja = ofertaAcademica[confNrc]; let nrcSalvador = reubicarMateriaInteligente(vieja.clave, confNrc);
                if(nrcSalvador) { horarioActual.push(nrcSalvador); showToast('Reubicación exitosa: "' + vieja.materia + '" se movió al NRC ' + nrcSalvador, 'ok'); }
                else { showToast('No se encontró horario libre para "' + vieja.materia + '". Fue removida.', 'error'); }
            });
        } else { return; }
    } else { horarioActual.push(nrc); showToast('NRC ' + nrc + ' agregado a tu horario.', 'ok'); }

    document.getElementById('nrcHorario').value = ''; guardarHorario(); renderizarHorario();
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
}

async function limpiarHorario() {
    const vaciar = await confirmArcade({ titulo: 'Vaciar horario', mensaje: '¿Estás seguro de vaciar el calendario de horarios?', textoConfirmar: 'Sí, vaciar', textoCancelar: 'Cancelar' });
    if(vaciar) { horarioActual = []; guardarHorario(); renderizarHorario(); if (typeof actualizarOnboarding === 'function') actualizarOnboarding(); showToast('Horario vaciado.', 'info'); }
}

function renderizarHorario() {
    if (typeof renderizarOpcionesCiclo === 'function') renderizarOpcionesCiclo();
    const grid = document.getElementById('gridCalendario'); if(!grid) return;
    let html = `<div class="cal-header" style="grid-row:1; grid-column:1;"></div>`; 
    DIAS_NOMBRE.forEach((d, idx) => html += `<div class="cal-header" style="grid-row:1; grid-column:${idx+2};">${d}</div>`);
    for(let i = 7; i <= 21; i++) { 
        let row = i - 5;
        html += `<div class="cal-hora" style="grid-row:${row}; grid-column:1;">${i}:00</div>`; 
        for(let j=0; j<6; j++) { html += `<div class="cal-celda" style="grid-row:${row}; grid-column:${j+2};"></div>`; } 
    }
    grid.innerHTML = html;
    renderListaHorarioActual();

    const vacioHorario = document.getElementById('vacioHorario');
    if (vacioHorario) {
        if (Object.keys(ofertaAcademica).length === 0) {
            vacioHorario.style.display = 'block';
            vacioHorario.innerHTML = '<h3>Aún no has descargado la oferta</h3><p>Descarga la oferta académica arriba para ver horarios reales del SIIAU.</p><div class="empty-acciones"><button class="btn-green" onclick="cargarDatosDemo()">Probar con datos demo</button></div>';
        } else if (horarioActual.length === 0) {
            vacioHorario.style.display = 'block';
            vacioHorario.innerHTML = '<h3>Tu horario está vacío</h3><p>Agrega un NRC arriba, o genera opciones automáticamente.</p><div class="empty-acciones"><button class="btn-submit" onclick="cambiarPagina(\'generador-page\')">Ir al generador</button></div>';
        } else {
            vacioHorario.style.display = 'none';
            vacioHorario.innerHTML = '';
        }
    }

    if(Object.keys(ofertaAcademica).length === 0) return;
    
    const paletaColores = ['#ff5d64', '#ff9140', '#ffd23f', '#6fdc6e', '#4fd6c9', '#5aaaff', '#ab8cff', '#ff7cc8', '#c7e35a'];
    let colorMap = {}; let colorIndex = 0;

    horarioActual.forEach(nrc => {
        let curso = ofertaAcademica[nrc];
        if(curso) {
            if(!colorMap[curso.clave]) { colorMap[curso.clave] = paletaColores[colorIndex % paletaColores.length]; colorIndex++; }
            let colorClase = colorMap[curso.clave];

            curso.horarios.forEach(h => {
                if(h.inicio === "00:00" || h.inicio === "0:00") return; 
                let diaIndex = DIAS_LETRA.indexOf(h.dia);
                if(diaIndex !== -1) {
                    let startMin = convertirHoraAMinutos(h.inicio) - 420; let endMin = convertirHoraAMinutos(h.fin) - 420; let duracion = endMin - startMin;
                    let topOffset = (startMin % 60) * (60 / 60); let altura = duracion * (60 / 60); let gridRowStart = Math.floor(startMin / 60) + 2; let gridCol = diaIndex + 2;
                    let rgbaBg = hexToRgba(colorClase, 0.22);
                    let edificioAula = (h.edificio && h.aula) ? `(${h.edificio}-${h.aula})` : `(Sin Aula)`;
                    let profesor = curso.profesor || 'Por definir';

                    let div = document.createElement('div'); div.className = 'bloque-clase'; div.style.gridColumn = gridCol; div.style.gridRow = `${gridRowStart} / span ${Math.ceil(duracion/60)}`;
                    div.style.setProperty('--color', colorClase); div.style.setProperty('--tint', rgbaBg);
                    div.style.marginTop = `${topOffset}px`; div.style.height = `${altura - 4}px`; div.style.zIndex = 10;
                    div.innerHTML = `<strong class="bc-titulo">${curso.materia}</strong><span class="bc-meta">${nrc} | ${profesor}</span><span class="bc-aula">${edificioAula}</span>`;
                    div.title = 'Toca para cambiar de grupo o eliminar';
                    div.onclick = () => abrirOpcionesMateriaHorario(nrc);
                    grid.appendChild(div);
                }
            });
        }
    });
}
// =================================================================
// 8b. CAMBIAR DE GRUPO O ELIMINAR UNA MATERIA DEL HORARIO PLANEADO
// Misma lógica que "cambiar maestro" en una opción del generador
// (09-generador.js): primero los grupos que entran sin mover nada,
// después los que exigen reacomodar otra materia (con el detalle de
// cuál se mueve y a qué grupo). Aquí se aplica sobre horarioActual.
// =================================================================

// Lista de materias del horario planeado bajo el calendario. Sirve
// también para NRC que ya no están en la oferta descargada (no se
// dibujan en la rejilla, pero sí se pueden eliminar desde aquí).
function renderListaHorarioActual() {
    const cont = document.getElementById('listaHorarioActual');
    if (!cont) return;
    if (!horarioActual.length) { cont.innerHTML = ''; return; }

    let html = '<h3 class="lista-horario-titulo">Materias en tu horario</h3><ul class="gen-list">';
    horarioActual.forEach(nrc => {
        const curso = ofertaAcademica[nrc];
        if (curso) {
            html += `<li class="clicable" onclick="abrirOpcionesMateriaHorario('${nrc}')" title="Toca para cambiar de grupo o eliminar">
                <div style="min-width:0;">
                    <strong>${curso.materia}</strong> <span class="clave">${curso.clave}</span>
                    <small class="lista-horario-meta">NRC ${nrc} · ${curso.profesor || 'Por definir'} · ${formatearHorariosMaestro(curso.horarios)}</small>
                </div>
                <span class="go">${pxIcon('chev')}</span>
            </li>`;
        } else {
            html += `<li class="clicable" onclick="abrirOpcionesMateriaHorario('${nrc}')" title="Toca para eliminarla">
                <div style="min-width:0;">
                    <strong>NRC ${nrc}</strong>
                    <small class="lista-horario-meta">Sin datos en la oferta descargada</small>
                </div>
                <span class="go">${pxIcon('chev')}</span>
            </li>`;
        }
    });
    cont.innerHTML = html + '</ul>';
}

function cerrarModalMateriaHorario() {
    const overlay = document.getElementById('modalMateriaHorarioOverlay');
    if (overlay) overlay.remove();
}

// Abre la ventana de opciones para una materia del horario planeado:
// cambiarla de grupo (sin mover nada / reacomodando otra) o eliminarla.
async function abrirOpcionesMateriaHorario(nrcActual) {
    const cursoActual = ofertaAcademica[nrcActual];
    cerrarModalMateriaHorario();

    const overlay = document.createElement('div');
    overlay.id = 'modalMateriaHorarioOverlay';
    overlay.className = 'modal-overlay sheet';
    overlay.onclick = (e) => { if (e.target === overlay) cerrarModalMateriaHorario(); };

    const titulo = cursoActual ? cursoActual.materia : 'NRC ' + nrcActual;
    const subtitulo = cursoActual
        ? `${cursoActual.clave} · NRC ${nrcActual} · ${cursoActual.profesor || 'Por definir'}`
        : 'Sin datos en la oferta descargada';
    overlay.innerHTML = `
        <div class="modal">
            <div class="modal-head">
                <div>
                    <h3>${titulo}</h3>
                    <p>${subtitulo}</p>
                </div>
                <button type="button" class="btn-icon-only" onclick="cerrarModalMateriaHorario()" aria-label="Cerrar">${pxIcon('x')}</button>
            </div>
            <div id="listaGruposHorarioModal" class="modal-body">
                <p class="hint" style="text-align:center; padding:20px 0;">Cargando opciones...</p>
            </div>
        </div>`;
    document.body.appendChild(overlay);

    const botonEliminar = `<div class="divisor"></div>
        <button type="button" class="btn-danger" style="width:100%;" onclick="eliminarMateriaHorario('${nrcActual}')">${pxIcon('x')} Eliminar del horario</button>`;

    const contenedor = document.getElementById('listaGruposHorarioModal');
    if (!cursoActual) {
        contenedor.innerHTML = `<p class="hint">Este NRC no está en la oferta descargada, así que no se puede cambiar de grupo. Solo puedes eliminarlo.</p>` + botonEliminar;
        return;
    }

    // Solo entran al cálculo los NRC que siguen en la oferta (choca() y el
    // puntaje leen ofertaAcademica[nrc]); los huérfanos se quedan intactos.
    const nrcs = horarioActual.filter(n => ofertaAcademica[n]);
    const posicion = nrcs.indexOf(nrcActual);
    const claveMateria = cursoActual.clave;
    // Grupos de la misma materia, sin repetir NRC que ya están en el horario.
    const candidatos = Object.keys(ofertaAcademica)
        .filter(k => ofertaAcademica[k].clave === claveMateria)
        .filter(k => k === nrcActual || !horarioActual.includes(k));

    // 1) Separar: sin choque contra el resto vs. con choque.
    const otras = nrcs.filter((_, i) => i !== posicion);
    let sinChoque = [];
    let conChoque = [];
    candidatos.forEach(nrc => {
        if (nrc === nrcActual || !choca(ofertaAcademica[nrc], otras)) sinChoque.push(nrc);
        else conChoque.push(nrc);
    });

    // 2) Para cada candidato con choque, ver si la(s) materia(s) afectada(s)
    //    tienen otro grupo que no choque. Se respetan veto y restricciones
    //    del generador solo si ya se generaron opciones alguna vez (si no,
    //    prefsGeneradorGlobal no existe y no hay nada que respetar).
    const prefs = (window.prefsGeneradorGlobal && window.prefsGeneradorGlobal.type)
        ? window.prefsGeneradorGlobal : null;
    let poolsPorConflicto = {};
    let universoCupos = new Set(candidatos);

    conChoque.forEach(nrc => {
        const conflictos = [];
        let posible = true;
        nrcs.forEach((nrcOtra, idxReal) => {
            if (idxReal === posicion) return;
            if (choca(ofertaAcademica[nrc], [nrcOtra])) {
                const clave = ofertaAcademica[nrcOtra].clave;
                const pool = Object.keys(ofertaAcademica)
                    .filter(k => k !== nrcOtra && ofertaAcademica[k].clave === clave)
                    .filter(k => !horarioActual.includes(k))
                    .filter(k => !prefs || respetaRestricciones(ofertaAcademica[k], prefs));
                if (pool.length === 0) { posible = false; return; }
                pool.forEach(p => universoCupos.add(p));
                conflictos.push({ posReal: idxReal, pool });
            }
        });
        if (posible) poolsPorConflicto[nrc] = conflictos;
    });

    // 3) Cupos en vivo como referencia (badge), sin filtrar opciones: en el
    //    horario planeado el usuario decide aunque un grupo marque 0 hoy.
    let mapaCupos = null;
    let avisoCupos = '';
    try {
        const campoCarrera = document.getElementById('apiCarrera');
        if (campoCarrera && !campoCarrera.value.trim() && typeof obtenerCarreraActual === 'function') {
            campoCarrera.value = obtenerCarreraActual() || '';
        }
        mapaCupos = await consultarCuposEnVivo(Array.from(universoCupos));
    } catch (e) {
        avisoCupos = '<p class="aviso">No se pudo verificar cupos en vivo. Mostrando todas las opciones.</p>';
    }

    if (!document.getElementById('listaGruposHorarioModal')) return; // se cerró mientras esperábamos

    // Orden por encaje: el candidato que deje mejor horario completo arriba.
    sinChoque.sort((a, b) => puntajeConCambios(nrcs, { [posicion]: b }) - puntajeConCambios(nrcs, { [posicion]: a }));

    // 4) Resolver el reacomodo de cada candidato con choque (voraz, igual
    //    que en el generador: favorito manda, luego mejor puntaje).
    const favoritos = (window.prefsGeneradorGlobal && window.prefsGeneradorGlobal.favoritos) || [];
    let reacomodos = [];

    conChoque.forEach(nrc => {
        if (!poolsPorConflicto[nrc]) return;

        const posicionesEnConflicto = poolsPorConflicto[nrc].map(c => c.posReal);
        let fijos = [nrc, ...nrcs.filter((_, i) => i !== posicion && !posicionesEnConflicto.includes(i))];

        const cambios = [];
        let ok = true;

        for (const conflicto of poolsPorConflicto[nrc]) {
            let opciones = conflicto.pool.filter(k => !choca(ofertaAcademica[k], fijos));
            if (opciones.length === 0) { ok = false; break; }

            const baseReemplazos = { [posicion]: nrc };
            cambios.forEach(c => { baseReemplazos[c.posReal] = c.nrcNuevo; });
            poolsPorConflicto[nrc].forEach(c => { if (baseReemplazos[c.posReal] === undefined) baseReemplazos[c.posReal] = nrcs[c.posReal]; });
            let elegido = null;
            let mejorClave = -Infinity;
            opciones.forEach(op => {
                const esFav = favoritos.includes((ofertaAcademica[op].profesor || '').trim()) ? 1 : 0;
                const puntaje = puntajeConCambios(nrcs, Object.assign({}, baseReemplazos, { [conflicto.posReal]: op }));
                const clave = esFav * 100000 + puntaje;
                if (clave > mejorClave) { mejorClave = clave; elegido = op; }
            });
            fijos.push(elegido);
            cambios.push({ posReal: conflicto.posReal, nrcViejo: nrcs[conflicto.posReal], nrcNuevo: elegido });
        }

        if (ok) reacomodos.push({ nrc, cambios });
    });

    reacomodos.forEach(r => {
        const reemplazos = { [posicion]: r.nrc };
        r.cambios.forEach(c => { reemplazos[c.posReal] = c.nrcNuevo; });
        r.puntaje = puntajeConCambios(nrcs, reemplazos) - (r.cambios.length * 100);
    });
    reacomodos.sort((a, b) => b.puntaje - a.puntaje);

    window.reacomodosHorarioTemp = reacomodos;
    window.cambioHorarioCtx = { nrcActual };

    let html = avisoCupos;
    html += `<div class="modal-sec ok">${pxIcon('check')} Disponibles sin mover nada</div>`;
    if (sinChoque.length === 0) {
        html += `<p class="hint">Ningún otro grupo entra sin chocar con tu horario.</p>`;
    } else {
        sinChoque.forEach(nrc => {
            html += filaMaestro(nrc, nrcActual, mapaCupos, `onclick="aplicarCambioGrupoHorario('${nrc}')"`);
        });
    }

    html += `<div class="modal-sec warn">${pxIcon('swap')} Requieren reacomodar otra materia</div>`;
    if (reacomodos.length === 0) {
        html += `<p class="hint">No hay forma de reacomodar ningún otro grupo sin chocar${prefs ? ' (respetando tu veto y restricciones del generador)' : ''}.</p>`;
    } else {
        reacomodos.forEach((r, idx) => {
            const detalleCambios = r.cambios.map(c => {
                const m = ofertaAcademica[c.nrcNuevo];
                return `<div class="cambio-detalle">→ Mueve <strong>${m.materia}</strong> a Prof: ${m.profesor || 'Por definir'} (${formatearHorariosMaestro(m.horarios)})</div>`;
            }).join('');
            html += filaMaestro(r.nrc, nrcActual, mapaCupos, `onclick="aplicarReacomodoHorario(${idx})"`, detalleCambios);
        });
    }

    contenedor.innerHTML = html + botonEliminar;
}

// Cambia solo el grupo de la materia seleccionada (caso "sin mover nada").
function aplicarCambioGrupoHorario(nuevoNrc) {
    const ctx = window.cambioHorarioCtx;
    if (!ctx) return;
    if (nuevoNrc === ctx.nrcActual) { cerrarModalMateriaHorario(); return; }

    const otras = horarioActual.filter(n => n !== ctx.nrcActual && ofertaAcademica[n]);
    if (choca(ofertaAcademica[nuevoNrc], otras)) {
        showToast('Ese grupo choca con otra materia de tu horario. Elige otro.', 'error');
        return;
    }

    horarioActual = horarioActual.map(n => n === ctx.nrcActual ? nuevoNrc : n);
    guardarHorario(); renderizarHorario(); cerrarModalMateriaHorario();
    showToast('Grupo cambiado: "' + ofertaAcademica[nuevoNrc].materia + '" ahora es el NRC ' + nuevoNrc + '.', 'ok');
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
}

// Aplica un reacomodo completo: el grupo elegido y el de la(s) materia(s)
// que había que mover para que dejaran de chocar.
function aplicarReacomodoHorario(idx) {
    const ctx = window.cambioHorarioCtx;
    const reacomodo = window.reacomodosHorarioTemp && window.reacomodosHorarioTemp[idx];
    if (!ctx || !reacomodo) return;

    horarioActual = horarioActual.map(n => n === ctx.nrcActual ? reacomodo.nrc : n);
    reacomodo.cambios.forEach(c => {
        horarioActual = horarioActual.map(n => n === c.nrcViejo ? c.nrcNuevo : n);
    });
    guardarHorario(); renderizarHorario(); cerrarModalMateriaHorario();

    const movidas = reacomodo.cambios.map(c => '"' + ofertaAcademica[c.nrcNuevo].materia + '" al NRC ' + c.nrcNuevo).join(', ');
    showToast('Grupo cambiado al NRC ' + reacomodo.nrc + ' y se movió ' + movidas + '.', 'ok');
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
}

// Elimina una materia del horario planeado (con confirmación).
async function eliminarMateriaHorario(nrc) {
    const curso = ofertaAcademica[nrc];
    const nombre = curso ? curso.materia : 'el NRC ' + nrc;
    const eliminar = await confirmArcade({ titulo: 'Eliminar materia', mensaje: '¿Eliminar "' + nombre + '" de tu horario?', textoConfirmar: 'Sí, eliminar', textoCancelar: 'Cancelar' });
    if (!eliminar) return;

    horarioActual = horarioActual.filter(n => n !== nrc);
    guardarHorario(); renderizarHorario(); cerrarModalMateriaHorario();
    showToast('"' + nombre + '" se eliminó de tu horario.', 'info');
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
}
