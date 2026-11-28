// =================================================================
// 8. CONEXIÓN SIIAU Y HORARIOS MANUALES
// =================================================================
async function descargarOfertaAPI() {
    // Reintento manual del botón "Extraer oferta": si los campos están
    // vacíos usa el ciclo actual (ver 15-sesion.js), centro CUCEI y la
    // carrera activa.
    const ciclo = document.getElementById('apiCiclo').value || (typeof cicloActual === 'function' ? cicloActual() : '202620');
    const centro = document.getElementById('apiCentro').value || 'D';
    const carrera = (document.getElementById('apiCarrera').value.trim().toUpperCase()) || (typeof obtenerCarreraActual === 'function' ? obtenerCarreraActual() : 'INQU');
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
    const centro = document.getElementById('apiCentro') && document.getElementById('apiCentro').value ? document.getElementById('apiCentro').value : 'D';
    let carrera = document.getElementById('apiCarrera') ? document.getElementById('apiCarrera').value.trim().toUpperCase() : '';

    // Si falta la carrera (el campo apiCarrera está vacío), en vez de tronar el
    // request directo, pedimos la carrera con una ventana flotante y seguimos
    // con la consulta en cuanto el usuario elige una.
    if (!carrera) {
        carrera = await pedirCarrera();
        const campo = document.getElementById('apiCarrera');
        if (campo) campo.value = carrera; // se queda guardado para las próximas consultas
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
    { id: 'INME', nombre: 'Ingeniería Mecánica Eléctrica' }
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
                    grid.appendChild(div);
                }
            });
        }
    });
}