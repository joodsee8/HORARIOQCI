// =================================================================
// 2. INICIO Y CARGA DE DATOS
// =================================================================
window.onload = async function() {
    let carrera = 'INQU';
    try {
        // Sincroniza el botón de tema con lo guardado (el <head> ya aplicó
        // data-theme antes del primer pintado; aquí solo se ajustan el
        // icono y los metas).
        try { aplicarTema(localStorage.getItem('tema_qci') || 'oscuro', false); } catch (e) {}
        actualizarRelojWin95();
        try {
            // Sesión por código + catálogo + restauración silenciosa desde la nube
            carrera = await inicializarSesionYOferta() || 'INQU';
        } catch (e) {
            // Si 15-sesion.js no cargó por algún motivo, inicio clásico
            carrera = localStorage.getItem('carreraSeleccionada') || 'INQU';
            const selector = document.getElementById('selectorCarrera');
            if (selector) selector.value = carrera;
            cambiarCatalogoCarrera();
        }
        sanitizarDatosGuardados();
        procesarNormatividadYDependencias();
        actualizarVistas();
        if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
        renderizarHorario();
    } finally {
        // La pantalla se quita en cuanto el contenido local está pintado,
        // sin esperar a la red: antes se quedaba pegada mientras se
        // descargaba la oferta del SIIAU.
        ocultarPantallaCarga();
    }
    // Oferta del ciclo actual, en segundo plano: si la caché no coincide,
    // se descarga sola y avisa con toast al terminar (ella misma vuelve
    // a renderizar el horario). No retiene la pantalla de carga.
    try { await asegurarOfertaActual(carrera); } catch (e) { /* el error ya se muestra como toast */ }
};

// Quita la pantalla de carga (index.html) cuando la app ya arrancó.
function ocultarPantallaCarga() {
    const p = document.getElementById('pantallaCarga');
    if (p) p.remove();
}

// ---- Temas (menú del topbar, nav.html) ----
// 'oscuro' y 'claro' son el arcade de siempre; 'terminal' y 'win95'
// son los retro nuevos. Cada tema define su icono (el botón muestra
// el tema activo), si es claro u oscuro y el color del navegador.
// El menú marca la opción activa; un valor guardado inválido cae
// a 'oscuro' (el tema por defecto).
const TEMAS_QCI = {
    oscuro:   { icono: 'moon',     claro: false, color: '#14122b' },
    claro:    { icono: 'sun',      claro: true,  color: '#efe9d6' },
    terminal: { icono: 'terminal', claro: false, color: '#02120a' },
    win95:    { icono: 'window',   claro: true,  color: '#008282' }
};
function aplicarTema(tema, guardar) {
    if (!TEMAS_QCI[tema]) tema = 'oscuro';
    const cfg = TEMAS_QCI[tema];
    if (tema === 'oscuro') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', tema);
    document.documentElement.style.colorScheme = cfg.claro ? 'light' : 'dark';
    const metaColor = document.querySelector('meta[name="theme-color"]');
    if (metaColor) metaColor.setAttribute('content', cfg.color);
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.setAttribute('content', cfg.claro ? 'light' : 'dark');
    // El icono muestra el tema activo.
    const icono = document.getElementById('iconoTema');
    if (icono) { icono.dataset.pxi = cfg.icono; icono.innerHTML = pxIcon(cfg.icono); }
    // Marca la opción activa en el menú.
    document.querySelectorAll('#menuTema [data-tema]').forEach(b => {
        b.classList.toggle('activo', b.dataset.tema === tema);
    });
    if (guardar) { try { localStorage.setItem('tema_qci', tema); } catch (e) {} }
}
function toggleMenuTema() {
    const menu = document.getElementById('menuTema');
    if (menu) menu.classList.toggle('abierto');
}
function elegirTema(tema) {
    aplicarTema(tema, true);
    const menu = document.getElementById('menuTema');
    if (menu) menu.classList.remove('abierto');
}
// Reloj de la taskbar (tema Windows 95): se actualiza siempre, pero
// solo se ve en ese tema (el CSS oculta #relojWin95 en los demás).
// El intervalo reintenta solo si el nav aún no estaba inyectado.
function actualizarRelojWin95() {
    const r = document.getElementById('relojWin95');
    if (!r) return;
    const ahora = new Date();
    r.textContent = String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
}
setInterval(actualizarRelojWin95, 30000);

// Cierra el menú al tocar fuera de él (el botón y el menú mismos no lo cierran).
document.addEventListener('click', function (e) {
    const menu = document.getElementById('menuTema');
    if (!menu || !menu.classList.contains('abierto')) return;
    const btn = document.getElementById('btnTema');
    if (menu.contains(e.target) || (btn && btn.contains(e.target))) return;
    menu.classList.remove('abierto');
});

function sanitizarDatosGuardados() {
    let arreglado = false;
    materias.forEach(m => {
        if (m.prerequisito) {
            let padre = materias.find(p => p.nrc === m.prerequisito);
            if (padre && padre.prerequisito === m.nrc) { m.prerequisito = ''; padre.prerequisito = ''; arreglado = true; }
        }
        if (m.correquisito === undefined) { m.correquisito = ''; arreglado = true; }
    });
    if(arreglado) guardarDatos(); 
}

