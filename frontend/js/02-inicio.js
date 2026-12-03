// =================================================================
// 2. INICIO Y CARGA DE DATOS
// =================================================================
window.onload = async function() {
    try {
        // Sincroniza el botón de tema con lo guardado (el <head> ya aplicó
        // data-theme antes del primer pintado; aquí solo se ajustan el
        // icono y los metas).
        try { aplicarTema(localStorage.getItem('tema_qci') || 'oscuro', false); } catch (e) {}
        let carrera = 'INQU';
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
        // Oferta del ciclo actual: si la caché no coincide, se descarga sola
        try { await asegurarOfertaActual(carrera); } catch (e) { /* el error ya se muestra como toast */ }
        renderizarHorario();
    } finally {
        ocultarPantallaCarga();
    }
};

// Quita la pantalla de carga (index.html) cuando la app ya arrancó.
function ocultarPantallaCarga() {
    const p = document.getElementById('pantallaCarga');
    if (p) p.remove();
}

// ---- Tema claro / oscuro (botón del topbar, nav.html) ----
// 'claro' pone <html data-theme="claro"> (style.css redefine las
// variables); 'oscuro' lo quita y vuelve al tema por defecto.
function aplicarTema(tema, guardar) {
    const claro = tema === 'claro';
    if (claro) document.documentElement.setAttribute('data-theme', 'claro');
    else document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = claro ? 'light' : 'dark';
    const metaColor = document.querySelector('meta[name="theme-color"]');
    if (metaColor) metaColor.setAttribute('content', claro ? '#efe9d6' : '#14122b');
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.setAttribute('content', claro ? 'light' : 'dark');
    // El icono muestra el tema al que se cambia: sol en oscuro, luna en claro.
    const icono = document.getElementById('iconoTema');
    if (icono) { icono.dataset.pxi = claro ? 'moon' : 'sun'; icono.innerHTML = pxIcon(icono.dataset.pxi); }
    const btn = document.getElementById('btnTema');
    if (btn) btn.setAttribute('aria-label', claro ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
    if (guardar) { try { localStorage.setItem('tema_qci', tema); } catch (e) {} }
}
function toggleTema() {
    const claro = document.documentElement.getAttribute('data-theme') === 'claro';
    aplicarTema(claro ? 'oscuro' : 'claro', true);
}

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

