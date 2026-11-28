// =================================================================
// 2. INICIO Y CARGA DE DATOS
// =================================================================
window.onload = async function() {
    try {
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

