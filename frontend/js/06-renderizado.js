// =================================================================
// 6. RENDERIZADO VISUAL (Malla, Listas, Exportar)
// =================================================================
function actualizarVistas() {
    const creditosTotales = obtenerCreditosAprobados();
    const pct = Math.min(100, Math.round((creditosTotales / CREDITOS_TOTALES) * 100)) + '%';
    ['indicadorCreditosListas', 'indicadorCreditosMalla'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerText = `Obtenidos: ${creditosTotales} / ${CREDITOS_TOTALES}`;
        el.style.setProperty('--pct', pct);   // llena la barra de XP del chip
    });
    renderizarListas(); renderizarMalla(); renderizarSeccionesBloqueadas(creditosTotales); 
    actualizarDropdownSemestresGenerador();
}

function actualizarDropdownSemestresGenerador() {
    const sel = document.getElementById('selSemestreGenerador');
    if(!sel) return;
    sel.innerHTML = '<option value="">Cargar de Semestre...</option>';
    if(materias.length === 0) return;
    const semestresUnicos = [...new Set(materias.map(m => m.semestre))].sort((a,b) => a - b);
    semestresUnicos.forEach(s => { sel.innerHTML += `<option value="${s}">${etiquetaSemestre(s)}</option>`; });
}

// Un semestre es "de Proyectos Modulares" cuando todas sus materias son
// proyectos modulares (INDU sem. 9, INME sem. 10). En INQU los proyectos
// van mezclados en su semestre, así que ahí no se etiqueta ninguno.
function esSemestreProyectos(s) {
    const n = Number(s);
    const mat = materias.filter(m => m.semestre === n);
    return mat.length > 0 && mat.every(m => m.nombre.startsWith('PROYECTO MODULAR'));
}
function etiquetaSemestre(s) { return esSemestreProyectos(s) ? 'Proyectos Modulares' : `Semestre ${s}`; }

function getEstadoHtml(m) {
    const etiquetas = { aprobada: 'Aprobada', convalidada: 'Convalidada', reprobada: 'Reprobada', cursando: 'Cursando' };
    const est = etiquetas[m.estado] ? m.estado : 'pendiente';
    return `<span class="badge-estado st-${est}">${etiquetas[est] || 'Pendiente'}</span>`;
}

function renderizarListas() {
    const contenedor = document.getElementById('contenedorListas'); contenedor.innerHTML = '';
    if(materias.length === 0) { contenedor.innerHTML = '<div class="empty-state"><h3>Aún no tienes materias</h3><p>Registra tu malla para verla por semestre, o prueba con 6 materias demo reales de INQU.</p><div class="empty-acciones"><button class="btn-submit" onclick="cambiarPagina(\'form-page\')">Registrar materia</button><button class="btn-green" onclick="cargarDatosDemo()">Probar con datos demo</button></div></div>'; return; }

    const materiasPorSemestre = {};
    materias.forEach(m => { if(!materiasPorSemestre[m.semestre]) materiasPorSemestre[m.semestre] = []; materiasPorSemestre[m.semestre].push(m); });

    Object.keys(materiasPorSemestre).sort((a,b) => a - b).forEach(semestre => {
        const matSem = materiasPorSemestre[semestre];
        const credProyectados = matSem.reduce((sum, m) => m.estado !== 'reprobada' ? sum + m.creditos : sum, 0);
        const credObtenidos = matSem.filter(m => m.estado === 'aprobada' || m.estado === 'convalidada').reduce((sum, m) => sum + m.creditos, 0);
        
        let tienePracticas = matSem.some(m => m.nrc === 'IA896');
        let alertaHtml = ((credProyectados > 45 && !tienePracticas) || matSem.length > 8) ? `<span class="alerta-sobrecarga">${pxIcon('warn')} Sobrecargado</span>` : '';

        const details = document.createElement('details'); details.className = 'semestre-block';
        let html = `
            <summary class="semestre-summary">
                <div class="sem-title">${etiquetaSemestre(semestre)} ${alertaHtml}</div>
                <div class="sem-stats">
                    <span>Proyectados: <strong>${credProyectados}</strong></span>
                    <span class="ok">Obtenidos: <strong>${credObtenidos}</strong></span>
                    <select class="batch-select" aria-label="Cambiar estado de todo el semestre" onclick="event.stopPropagation()" onchange="cambiarEstadoSemestre(${semestre}, this.value); this.value='';">
                        <option value="">Lote...</option>
                        <option value="pendiente">Pendiente</option>
                        <option value="cursando">Cursando</option>
                        <option value="aprobada">Aprobada</option>
                    </select>
                </div>
            </summary>
            <div class="sem-body">`;

        matSem.forEach(m => {
            let badgeNormativo = m.esArt34 ? '<span class="badge-estado badge-art34">Art. 34</span>' : '';
            if (m.esArt34 && m.estado === 'reprobada') badgeNormativo = '<span class="badge-estado badge-art35">ART. 35</span>';
            let gradeText = (m.estado === 'aprobada' || m.estado === 'reprobada' || m.estado === 'convalidada') ? `Nota: ${m.calificacion}` : '';

            html += `
                <div class="materia-item" style="--color:${m.color};">
                    <div class="materia-info">
                        <div class="materia-nombre">${m.nombre} <span class="materia-col">(Columna ${m.letra})</span> ${badgeNormativo}</div>
                        <div class="materia-meta">NRC: ${m.nrc} · Créditos: ${m.creditos}</div>
                        <div>${getEstadoHtml(m)}<span class="materia-nota">${gradeText}</span></div>
                    </div>
                    <div class="materia-acciones">
                        <button class="btn-editar" onclick="editarMateria('${m.nrc}')">Editar</button>
                        <button class="btn-eliminar" onclick="eliminarMateria('${m.nrc}')">Borrar</button>
                    </div>
                </div>`;
        });
        html += `</div>`;
        details.innerHTML = html;
        contenedor.appendChild(details);
    });
}

function renderizarMalla() {
    const contenedor = document.getElementById('contenedorMalla'); contenedor.innerHTML = ''; if(materias.length === 0) { contenedor.innerHTML = '<div class="empty-state"><h3>Aún no tienes materias</h3><p>Registra tu malla para verla en forma de tabla, o prueba con 6 materias demo reales de INQU.</p><div class="empty-acciones"><button class="btn-submit" onclick="cambiarPagina(\'form-page\')">Registrar materia</button><button class="btn-green" onclick="cargarDatosDemo()">Probar con datos demo</button></div></div>'; return; }

    const maxSemestre = Math.max(...materias.map(m => m.semestre));
    let maxLetraCode = 72; materias.forEach(m => { if(m.letra) { let code = m.letra.charCodeAt(0); if(code > maxLetraCode) maxLetraCode = code; } });
    let letrasDinamicas = []; for(let i = 65; i <= maxLetraCode; i++) { letrasDinamicas.push(String.fromCharCode(i)); }

    // El ancho de columnas vive en el CSS (.malla-grid); aquí solo se indica cuántas son.
    let htmlMalla = `<div class="malla-grid" style="--cols:${letrasDinamicas.length};"><div class="malla-header malla-corner">Sem.</div>`;
    
    letrasDinamicas.forEach(l => htmlMalla += `<div class="malla-header malla-letra">${l}</div>`);
    htmlMalla += `<div class="malla-header">Total</div>`;

    for(let s = 1; s <= maxSemestre; s++) {
        let creditosTotales = 0;
        const esProy = esSemestreProyectos(s);
        if (esProy) htmlMalla += `<div class="malla-proyectos-banner">Proyectos Modulares</div>`;
        htmlMalla += esProy
            ? `<div class="malla-header malla-sem" title="Proyectos Modulares">PM</div>`
            : `<div class="malla-header malla-sem">${s}</div>`;
        
        let materiasEspecialesSemestre = materias.filter(m => m.semestre === s && NRC_ESPECIALES.includes(m.nrc));
        
        letrasDinamicas.forEach(letra => {
            const materia = materias.find(m => m.semestre === s && m.letra === letra && !NRC_ESPECIALES.includes(m.nrc));
            if (materia) {
                if (materia.estado !== 'reprobada') { creditosTotales += materia.creditos; }
                let prHtml = ''; if (materia.prerequisito) { let prMat = materias.find(x => x.nrc === materia.prerequisito); if (prMat) prHtml = `<div class="badge-pr">PR: ${prMat.semestre}${prMat.letra}</div>`; }
                let crHtml = ''; if (materia.correquisito) { let crMat = materias.find(x => x.nrc === materia.correquisito); if (crMat) crHtml = `<div class="badge-sm">SM: ${crMat.semestre}${crMat.letra}</div>`; }
                let gradeHtml = (materia.estado === 'aprobada' || materia.estado === 'reprobada' || materia.estado === 'convalidada') ? `<span class="materia-nota m-cred">Nota: <strong>${materia.calificacion}</strong></span>` : '';
                let rgbaBg = hexToRgba(materia.color, 0.2); 
                let isReprobadaClass = (materia.estado === 'reprobada') ? 'is-reprobada' : '';

                htmlMalla += `
                    <div class="malla-cell">
                        <div class="malla-materia ${isReprobadaClass}" style="--color:${materia.color}; --tint:${rgbaBg};">
                            <div class="etiquetas-coord">${prHtml} ${crHtml}</div>
                            <span class="materia-nrc">${materia.nrc}</span>
                            <span class="m-nombre">${materia.nombre}</span>
                            <span class="m-cred">Créditos: ${materia.creditos}</span>
                            ${gradeHtml}
                            ${getEstadoHtml(materia)}
                        </div>
                    </div>`;
            } else { htmlMalla += `<div class="malla-cell"></div>`; }
        });

        materiasEspecialesSemestre.forEach(m => { if (m.estado !== 'reprobada') creditosTotales += m.creditos; });
        let tienePracticas = materiasEspecialesSemestre.some(m => m.nrc === 'IA896');
        let claseTotal = (creditosTotales > 45 && !tienePracticas) ? 'tot-over' : (creditosTotales >= 30 ? 'tot-ok' : 'tot-warn');

        htmlMalla += `<div class="malla-header total-creditos ${claseTotal}"><span>${creditosTotales}</span></div>`;

        materiasEspecialesSemestre.forEach(materia => {
            let gradeHtml = (materia.estado === 'aprobada' || materia.estado === 'reprobada' || materia.estado === 'convalidada') ? `<span class="materia-nota">Nota: <strong>${materia.calificacion}</strong></span>` : '';
            let isReprobadaClass = (materia.estado === 'reprobada') ? 'is-reprobada' : '';
            htmlMalla += `
                <div class="malla-bar-especial ${isReprobadaClass}" style="--color:#6fdc6e;">
                    <div class="barra-nombre">
                        <strong>${materia.nombre}</strong><span class="materia-nrc">(${materia.nrc})</span>
                    </div>
                    <div class="barra-datos">
                        <span>Créditos: ${materia.creditos}</span>${gradeHtml}${getEstadoHtml(materia)}
                    </div>
                </div>`;
        });
    }
    htmlMalla += `</div>`;
    contenedor.innerHTML = htmlMalla;
}

function renderizarSeccionesBloqueadas(creditos) {
    const faltan = CREDITOS_DESBLOQUEO - creditos;
    const htmlFinal = faltan > 0 
        ? `<div class="locked-screen"><h3>Bloqueado</h3><p>Te faltan <strong>${faltan}</strong> créditos aprobados para iniciar trámites.</p></div>`
        : `<div class="unlocked-screen"><h3>Desbloqueado</h3><p>Has alcanzado los créditos necesarios. Ya puedes iniciar tus trámites oficiales.</p></div>`;
    document.getElementById('contenidoSocial').innerHTML = htmlFinal;
    document.getElementById('contenidoPracticas').innerHTML = htmlFinal;
}

function exportarPDF() {
    const elemento = document.getElementById('contenedorMalla');
    const grid = elemento.querySelector('.malla-grid');
    const btn = document.getElementById('btnDescargaPdf');
    const txtOriginal = btn.innerHTML;
    
    let originalOverflow = ''; let originalWidth = '';
    if (grid) {
        originalOverflow = grid.style.overflowX; originalWidth = grid.style.width;
        grid.style.overflowX = 'visible'; grid.style.width = 'max-content'; elemento.style.width = 'max-content';
    }

    elemento.classList.add('pdf-mode');
    btn.innerHTML = 'Generando...'; btn.disabled = true;

    setTimeout(() => {
        const rect = elemento.getBoundingClientRect();
        const widthPx = rect.width + 40; const heightPx = rect.height + 40;
        const opciones = {
            margin: 10, filename: 'Malla_Gestión.pdf', image: { type: 'jpeg', quality: 1 },
            html2canvas: { scale: 3, useCORS: true, width: widthPx, height: heightPx, windowWidth: widthPx },
            jsPDF: { unit: 'px', format: [widthPx > heightPx ? widthPx : heightPx, widthPx > heightPx ? heightPx : widthPx], orientation: widthPx > heightPx ? 'landscape' : 'portrait' }
        };

        html2pdf().set(opciones).from(elemento).save().then(() => {
            if (grid) { grid.style.overflowX = originalOverflow || 'auto'; grid.style.width = originalWidth || 'auto'; elemento.style.width = 'auto'; }
            elemento.classList.remove('pdf-mode'); btn.innerHTML = txtOriginal; btn.disabled = false;
        });
    }, 100); 
}

// --- Exportar NRC a .txt (compatible con la extensión "SIIAU Registrador de NRC") ---
// Formato esperado por la extensión: un NRC por línea, sin encabezados, máx. 10.
function descargarTxtDeNrcs(nrcs, nombreArchivo = 'NRC.txt') {
    if (!nrcs || nrcs.length === 0) { showToast('No hay NRC para exportar.', 'error'); return; }

    let lista = nrcs;
    if (nrcs.length > 10) {
        showToast(`El SIIAU solo permite 10 NRC a la vez. Se exportarán solo los primeros 10 de los ${nrcs.length}.`, 'info');
        lista = nrcs.slice(0, 10);
    }

    const contenido = lista.join('\n');
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('NRC exportados a TXT (' + lista.length + ').', 'ok');
}

// Exporta el horario que tienes armado ahora mismo (horario-page).
function exportarNrcTxt() {
    descargarTxtDeNrcs(horarioActual, 'NRC.txt');
}