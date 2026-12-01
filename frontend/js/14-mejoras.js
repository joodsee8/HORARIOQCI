// =================================================================
// 14. MEJORAS DE EXPERIENCIA (onboarding, toasts, generador)
// =================================================================
// Vanilla JS, sin dependencias nuevas. Se carga DESPUÉS de 12-ux.js,
// así que todas las funciones de 01-13 ya existen cuando esto corre.
// Las funciones de aquí se usan en tiempo de ejecución (clics, generar),
// no en la carga, así que es seguro que 05-09 las llamen aunque este
// archivo se cargue al final.

// -----------------------------------------------------------------
// TOASTS + CONFIRMACIÓN ARCADE
// -----------------------------------------------------------------
function showToast(mensaje, tipo) {
    tipo = tipo || 'ok'; // 'ok' | 'error' | 'info'
    let cont = document.getElementById('contenedorToasts');
    if (!cont) {
        cont = document.createElement('div');
        cont.id = 'contenedorToasts';
        cont.className = 'toasts';
        cont.setAttribute('aria-live', 'polite');
        document.body.appendChild(cont);
    }
    const el = document.createElement('div');
    el.className = 'toast toast-' + tipo;
    const iconos = { ok: 'check', error: 'x', info: 'info' };
    const icono = document.createElement('span');
    icono.className = 'toast-icono';
    icono.innerHTML = (typeof pxIcon === 'function') ? pxIcon(iconos[tipo] || 'info') : '';
    const texto = document.createElement('span');
    texto.textContent = mensaje;
    el.appendChild(icono);
    el.appendChild(texto);
    cont.appendChild(el);
    setTimeout(function () {
        el.classList.add('salir');
        setTimeout(function () { el.remove(); }, 320);
    }, 4200);
}

function confirmArcade(opciones) {
    opciones = opciones || {};
    const titulo = opciones.titulo || '¿Seguro?';
    const mensaje = opciones.mensaje || '';
    const textoConfirmar = opciones.textoConfirmar || 'Sí, continuar';
    const textoCancelar = opciones.textoCancelar || 'Cancelar';
    return new Promise(function (resolve) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'modalConfirmArcade';
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.setAttribute('role', 'alertdialog');
        modal.setAttribute('aria-modal', 'true');
        const head = document.createElement('div');
        head.className = 'modal-head';
        const headTxt = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.textContent = titulo;
        const p = document.createElement('p');
        p.textContent = mensaje;
        headTxt.appendChild(h3);
        headTxt.appendChild(p);
        head.appendChild(headTxt);
        const body = document.createElement('div');
        body.className = 'modal-body';
        body.style.display = 'flex';
        body.style.gap = '12px';
        const btnSi = document.createElement('button');
        btnSi.type = 'button';
        btnSi.className = 'btn-submit btn-green';
        btnSi.textContent = textoConfirmar;
        const btnNo = document.createElement('button');
        btnNo.type = 'button';
        btnNo.className = 'btn-blue';
        btnNo.textContent = textoCancelar;
        body.appendChild(btnSi);
        body.appendChild(btnNo);
        modal.appendChild(head);
        modal.appendChild(body);
        overlay.appendChild(modal);
        let resuelto = false;
        const cerrar = function (valor) {
            if (resuelto) return;
            resuelto = true;
            document.removeEventListener('keydown', alTecla, true);
            overlay.remove();
            resolve(valor);
        };
        const alTecla = function (e) { if (e.key === 'Escape') cerrar(false); };
        document.addEventListener('keydown', alTecla, true);
        btnSi.onclick = function () { cerrar(true); };
        btnNo.onclick = function () { cerrar(false); };
        overlay.onclick = function (e) { if (e.target === overlay) cerrar(false); };
        document.body.appendChild(overlay);
        btnNo.focus();
    });
}

// -----------------------------------------------------------------
// ENTRADA ARCADE (adiós a `prompt` nativo)
// -----------------------------------------------------------------
// Como confirmArcade, pero con un campo de texto: devuelve
// Promise<string|null> — el texto capturado, o null si se cancela
// (botón Cancelar, Escape o tocar fuera). Enter confirma.
function inputArcade(opciones) {
    opciones = opciones || {};
    const titulo = opciones.titulo || 'Escribe un valor';
    const mensaje = opciones.mensaje || '';
    const valorInicial = (opciones.valorInicial === undefined || opciones.valorInicial === null) ? '' : String(opciones.valorInicial);
    const placeholder = opciones.placeholder || '';
    const tipo = opciones.tipo || 'text';
    const textoConfirmar = opciones.textoConfirmar || 'Guardar';
    const textoCancelar = opciones.textoCancelar || 'Cancelar';
    return new Promise(function (resolve) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'modalInputArcade';
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        const head = document.createElement('div');
        head.className = 'modal-head';
        const headTxt = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.textContent = titulo;
        const p = document.createElement('p');
        p.textContent = mensaje;
        headTxt.appendChild(h3);
        headTxt.appendChild(p);
        head.appendChild(headTxt);
        const body = document.createElement('div');
        body.className = 'modal-body';
        const input = document.createElement('input');
        input.type = tipo;
        input.className = 'modal-input';
        input.value = valorInicial;
        input.placeholder = placeholder;
        if (opciones.inputMode) input.inputMode = opciones.inputMode;
        if (opciones.maxLength) input.maxLength = opciones.maxLength;
        if (opciones.min !== undefined) input.min = opciones.min;
        if (opciones.max !== undefined) input.max = opciones.max;
        body.appendChild(input);
        const filaBotones = document.createElement('div');
        filaBotones.style.display = 'flex';
        filaBotones.style.gap = '12px';
        filaBotones.style.marginTop = '14px';
        const btnSi = document.createElement('button');
        btnSi.type = 'button';
        btnSi.className = 'btn-submit btn-green';
        btnSi.textContent = textoConfirmar;
        const btnNo = document.createElement('button');
        btnNo.type = 'button';
        btnNo.className = 'btn-blue';
        btnNo.textContent = textoCancelar;
        filaBotones.appendChild(btnSi);
        filaBotones.appendChild(btnNo);
        body.appendChild(filaBotones);
        modal.appendChild(head);
        modal.appendChild(body);
        overlay.appendChild(modal);
        let resuelto = false;
        const cerrar = function (valor) {
            if (resuelto) return;
            resuelto = true;
            document.removeEventListener('keydown', alTecla, true);
            overlay.remove();
            resolve(valor);
        };
        const alTecla = function (e) {
            if (e.key === 'Escape') cerrar(null);
            else if (e.key === 'Enter') cerrar(input.value);
        };
        document.addEventListener('keydown', alTecla, true);
        btnSi.onclick = function () { cerrar(input.value); };
        btnNo.onclick = function () { cerrar(null); };
        overlay.onclick = function (e) { if (e.target === overlay) cerrar(null); };
        document.body.appendChild(overlay);
        input.focus();
        input.select();
    });
}

// -----------------------------------------------------------------
// DESGLOSE DE UN HORARIO (para explicar el puntaje y ordenar)
// -----------------------------------------------------------------
function formatearMinutos(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function desgloseHorario(nrcs) {
    const dias = new Set();
    const porDia = {};
    let huecosMin = 0;
    let huecoMax = 0;
    let primeraMin = null;
    let ultimaMin = null;
    (nrcs || []).forEach(function (nrc) {
        const curso = (typeof ofertaAcademica !== 'undefined') ? ofertaAcademica[nrc] : null;
        if (!curso || !curso.horarios) return;
        curso.horarios.forEach(function (h) {
            if (!h || h.inicio === '00:00' || h.inicio === '0:00') return;
            dias.add(h.dia);
            const ini = convertirHoraAMinutos(h.inicio);
            const fin = convertirHoraAMinutos(h.fin);
            if (primeraMin === null || ini < primeraMin) primeraMin = ini;
            if (ultimaMin === null || fin > ultimaMin) ultimaMin = fin;
            if (!porDia[h.dia]) porDia[h.dia] = [];
            porDia[h.dia].push({ ini: ini, fin: fin });
        });
    });
    Object.keys(porDia).forEach(function (dia) {
        const clases = porDia[dia].sort(function (a, b) { return a.ini - b.ini; });
        for (let i = 0; i < clases.length - 1; i++) {
            const gap = clases[i + 1].ini - clases[i].fin;
            if (gap > 0) {
                huecosMin += gap;
                if (gap > huecoMax) huecoMax = gap;
            }
        }
    });
    return {
        diasOcupados: dias.size,
        diasLibres: 6 - dias.size,
        tieneSabado: dias.has('S'),
        huecosMin: huecosMin,
        huecoMax: huecoMax,
        primeraMin: primeraMin,
        ultimaMin: ultimaMin,
        primera: primeraMin === null ? '—' : formatearMinutos(primeraMin),
        ultima: ultimaMin === null ? '—' : formatearMinutos(ultimaMin)
    };
}

// -----------------------------------------------------------------
// 1. ONBOARDING + DATOS DEMO
// -----------------------------------------------------------------
// 6 materias reales de INQU, 1er semestre, sin prerrequisitos,
// tomadas de catalogoiq.json / catalogos/INQU.json y presentes en
// oferta_2026.json. No se inventó ninguna clave.
const DEMO_MATERIAS = [
    { nrc: 'I5800', nrcOriginal: 'I5800', nombre: 'CALCULO DIFERENCIAL E INTEGRAL', semestre: 1, letra: 'A', apertura: 'ambos', creditos: 8, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#58db33', recursamientoGenerado: false, esArt34: false },
    { nrc: 'I5802', nrcOriginal: 'I5802', nombre: 'ALGEBRA LINEAL', semestre: 1, letra: 'B', apertura: 'ambos', creditos: 8, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#58db33', recursamientoGenerado: false, esArt34: false },
    { nrc: 'I5804', nrcOriginal: 'I5804', nombre: 'QUIMICA GENERAL II', semestre: 1, letra: 'C', apertura: 'ambos', creditos: 9, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#58db33', recursamientoGenerado: false, esArt34: false },
    { nrc: 'I5809', nrcOriginal: 'I5809', nombre: 'ELECTRICIDAD Y MAGNETISMO', semestre: 1, letra: 'D', apertura: 'ambos', creditos: 6, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#58db33', recursamientoGenerado: false, esArt34: false },
    { nrc: 'I5873', nrcOriginal: 'I5873', nombre: 'ALGORITMOS Y PROGRAMAS', semestre: 1, letra: 'E', apertura: 'ambos', creditos: 4, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#ff75d3', recursamientoGenerado: false, esArt34: false },
    { nrc: 'I5814', nrcOriginal: 'I5814', nombre: 'ELEMENTOS DE EQUIPOS DE PROCESOS QUIMICOS', semestre: 1, letra: 'F', apertura: 'ambos', creditos: 7, estado: 'pendiente', calificacion: 0, prerequisito: '', correquisito: '', color: '#58db33', recursamientoGenerado: false, esArt34: false }
];

function actualizarOnboarding() {
    const card = document.getElementById('tarjetaInicio');
    if (!card) return;
    const hechoOferta = typeof ofertaAcademica !== 'undefined' && Object.keys(ofertaAcademica).length > 0;
    const hechoMalla = typeof materias !== 'undefined' && materias.length > 0;
    const hechoHorario = typeof horarioActual !== 'undefined' && horarioActual.length > 0;
    [['pasoOferta', hechoOferta], ['pasoMalla', hechoMalla], ['pasoHorario', hechoHorario]].forEach(function (par) {
        const li = document.getElementById(par[0]);
        if (!li) return;
        li.classList.toggle('hecho', !!par[1]);
        li.classList.toggle('pendiente', !par[1]);
        const est = li.querySelector('.paso-estado');
        if (est) est.innerHTML = par[1] ? pxIcon('check') + ' Hecho' : 'Pendiente';
    });
    const listo = document.getElementById('inicioListo');
    const demoBtn = document.getElementById('btnDemo');
    if (hechoOferta && hechoMalla && hechoHorario) {
        card.classList.add('completo');
        if (listo) listo.style.display = 'block';
        if (demoBtn) demoBtn.style.display = 'none';
    } else {
        card.classList.remove('completo');
        if (listo) listo.style.display = 'none';
        if (demoBtn) demoBtn.style.display = 'inline-flex';
    }
}

function cargarDatosDemo() {
    if (typeof materias === 'undefined') return;
    let agregadas = 0;
    DEMO_MATERIAS.forEach(function (demo) {
        if (materias.find(function (m) { return m.nrc === demo.nrc; })) return;
        let letra = demo.letra;
        if (materias.find(function (m) { return m.semestre === demo.semestre && m.letra === letra; })) {
            if (typeof encontrarLetraLibre === 'function') letra = encontrarLetraLibre(demo.semestre, letra);
        }
        materias.push(Object.assign({}, demo, { letra: letra }));
        agregadas++;
    });
    if (agregadas === 0) {
        showToast('Ya tienes las materias demo en tu malla.', 'info');
        return;
    }
    guardarDatos();
    if (typeof procesarNormatividadYDependencias === 'function') procesarNormatividadYDependencias();
    if (typeof actualizarVistas === 'function') actualizarVistas();
    actualizarOnboarding();
    showToast('Demo lista: se agregaron ' + agregadas + ' materias de 1er semestre (INQU). La oferta del ciclo actual se descarga sola.', 'ok');
}

// -----------------------------------------------------------------
// 3. GENERADOR: PROGRESO + CANCELAR
// -----------------------------------------------------------------
window.generadorCancelado = false;

function mostrarProgresoGenerador(porcentaje, texto) {
    const c = document.getElementById('progresoGenerador');
    if (!c) return;
    c.style.display = 'block';
    const barra = document.getElementById('barraProgresoGenerador');
    if (barra) barra.style.width = Math.max(0, Math.min(100, porcentaje)) + '%';
    const t = document.getElementById('textoProgresoGenerador');
    if (t) t.textContent = texto || '';
    const btn = document.getElementById('btnCancelarGenerador');
    if (btn) btn.style.display = 'inline-flex';
}

function ocultarProgresoGenerador() {
    const c = document.getElementById('progresoGenerador');
    if (c) c.style.display = 'none';
    const btn = document.getElementById('btnCancelarGenerador');
    if (btn) btn.style.display = 'none';
}

function cancelarGenerador() {
    window.generadorCancelado = true;
    mostrarProgresoGenerador(100, 'Cancelando…');
    showToast('Cancelando la generación…', 'info');
}

// -----------------------------------------------------------------
// 3. GENERADOR: FILTROS / ORDEN (sobre resultados ya generados)
// -----------------------------------------------------------------
window.filtrosGenerador = { orden: 'eficiencia', sinSabado: false, sinHuecosLargos: false, soloFijados: false };

function aplicarFiltrosGenerador() {
    const origFav = window.resultadosFavOriginal || window.resultadosFav || [];
    const origEfi = window.resultadosEfiOriginal || window.resultadosEfi || [];
    if (origFav.length === 0 && origEfi.length === 0) return false;
    const f = window.filtrosGenerador;
    const favs = (window.prefsGeneradorGlobal && window.prefsGeneradorGlobal.favoritos) || [];
    const preparar = function (arr) {
        return arr.map(function (nrcs) {
            return { nrcs: nrcs, d: desgloseHorario(nrcs), score: calcularPuntajeHorario(nrcs), fav: calcularPuntajeFavoritos(nrcs, favs) };
        });
    };
    const pasa = function (item) {
        if (f.sinSabado && item.d.tieneSabado) return false;
        if (f.sinHuecosLargos && item.d.huecoMax > 60) return false;
        if (f.soloFijados && !esHorarioFijado(item.nrcs)) return false;
        return true;
    };
    const ordenar = function (arr) {
        const items = preparar(arr).filter(pasa);
        if (f.orden === 'menos-dias') items.sort(function (a, b) { return a.d.diasOcupados - b.d.diasOcupados || b.score - a.score; });
        else if (f.orden === 'menos-huecos') items.sort(function (a, b) { return a.d.huecosMin - b.d.huecosMin || b.score - a.score; });
        else if (f.orden === 'salida-temprana') items.sort(function (a, b) {
            const pa = a.d.primeraMin === null ? 9999 : a.d.primeraMin;
            const pb = b.d.primeraMin === null ? 9999 : b.d.primeraMin;
            return pa - pb || b.score - a.score;
        });
        else if (f.orden === 'mas-favoritos') items.sort(function (a, b) { return b.fav - a.fav || b.score - a.score; });
        else items.sort(function (a, b) { return b.score - a.score; });
        return items.map(function (item) { return item.nrcs; });
    };
    window.resultadosFav = ordenar(origFav);
    window.resultadosEfi = ordenar(origEfi);
    resultadosMostrados = 0;
    window.cardState = {};
    const cont = document.getElementById('resultadosGenerador');
    const mas = document.getElementById('contenedorCargarMas');
    if (window.resultadosFav.length === 0 && window.resultadosEfi.length === 0) {
        if (cont) cont.innerHTML = '<div class="locked-screen"><h3>Sin opciones con esos filtros</h3><p>Ninguna combinación generada pasa los filtros. Prueba quitando “Sin sábado” o “Sin huecos largos”, o cambia el orden.</p><button class="btn-blue" onclick="limpiarFiltrosGenerador()">Quitar filtros</button></div>';
        if (mas) mas.style.display = 'none';
        return true;
    }
    if (cont) cont.innerHTML = '';
    if (typeof mostrarMasResultados === 'function') mostrarMasResultados();
    return true;
}

function limpiarFiltrosGenerador() {
    window.filtrosGenerador = { orden: 'eficiencia', sinSabado: false, sinHuecosLargos: false, soloFijados: false };
    const s = document.getElementById('selOrdenGenerador');
    if (s) s.value = 'eficiencia';
    ['chkSinSabado', 'chkSinHuecosLargos', 'chkSoloFijados'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.checked = false;
    });
    aplicarFiltrosGenerador();
}

function inicializarFiltrosGenerador() {
    const s = document.getElementById('selOrdenGenerador');
    if (s) s.addEventListener('change', function () {
        window.filtrosGenerador.orden = s.value;
        aplicarFiltrosGenerador();
    });
    [['chkSinSabado', 'sinSabado'], ['chkSinHuecosLargos', 'sinHuecosLargos'], ['chkSoloFijados', 'soloFijados']].forEach(function (par) {
        const el = document.getElementById(par[0]);
        if (el) el.addEventListener('change', function () {
            window.filtrosGenerador[par[1]] = el.checked;
            aplicarFiltrosGenerador();
        });
    });
}

// -----------------------------------------------------------------
// 3. GENERADOR: HORARIOS FIJADOS (favoritos, persisten en localStorage)
// -----------------------------------------------------------------
const CLAVE_FIJADOS = 'horarios_favoritos_qci';

function cargarHorariosFijados() {
    try {
        const raw = localStorage.getItem(CLAVE_FIJADOS);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x.length > 0; }) : [];
    } catch (e) { return []; }
}

function guardarHorariosFijados(lista) {
    try { localStorage.setItem(CLAVE_FIJADOS, JSON.stringify(lista)); } catch (e) {}
}

function claveHorario(nrcs) { return (nrcs || []).join(','); }

function esHorarioFijado(nrcs) { return cargarHorariosFijados().indexOf(claveHorario(nrcs)) !== -1; }

function toggleHorarioFijado(nrcs, uid) {
    const clave = claveHorario(nrcs);
    const lista = cargarHorariosFijados();
    const idx = lista.indexOf(clave);
    if (idx >= 0) {
        lista.splice(idx, 1);
        showToast('Horario quitado de fijados.', 'info');
    } else {
        lista.push(clave);
        showToast('Horario fijado. Lo verás arriba de los resultados.', 'ok');
    }
    guardarHorariosFijados(lista);
    renderizarFijados();
    if (uid && typeof renderizarTarjeta === 'function') {
        try { renderizarTarjeta(uid); } catch (e) {}
    }
}

function renderizarFijados() {
    const sec = document.getElementById('seccionFijados');
    const cont = document.getElementById('listaHorariosFijados');
    if (!sec || !cont) return;
    if (!window.cardState) window.cardState = {};
    const lista = cargarHorariosFijados();
    const validos = lista
        .map(function (k) { return k.split(',').filter(Boolean); })
        .filter(function (nrcs) {
            return nrcs.length > 0 && nrcs.every(function (n) { return ofertaAcademica && ofertaAcademica[n]; });
        });
    if (lista.length > 0 && validos.length === 0) {
        sec.style.display = 'block';
        cont.innerHTML = '<p class="hint">Tienes horarios fijados, pero primero carga la oferta académica para verlos.</p>';
        return;
    }
    if (validos.length === 0) {
        sec.style.display = 'none';
        cont.innerHTML = '';
        return;
    }
    sec.style.display = 'block';
    cont.innerHTML = '';
    validos.forEach(function (nrcs, i) {
        cont.innerHTML += armarTarjetaHorario(nrcs, i, 'FIJ');
    });
}

// -----------------------------------------------------------------
// INIT: se ejecuta al cargar (defer, después de loader.js y 01-13)
// -----------------------------------------------------------------
(function initMejoras() {
    try { inicializarFiltrosGenerador(); } catch (e) {}
    try { renderizarFijados(); } catch (e) {}
    try { actualizarOnboarding(); } catch (e) {}
    // Mantener el checklist al día cada vez que cambian los datos:
    // actualizarVistas() es el punto común (registro, respaldo, demo...).
    try {
        if (typeof actualizarVistas === 'function' && !window._actualizarVistasEnvuelta) {
            const orig = actualizarVistas;
            window._actualizarVistasEnvuelta = true;
            window.actualizarVistas = function () {
                orig();
                try { actualizarOnboarding(); } catch (e) {}
            };
        }
    } catch (e) {}
})();
