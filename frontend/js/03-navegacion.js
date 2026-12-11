// =================================================================
// 3. NAVEGACIÓN Y UI BÁSICA
// =================================================================
function toggleMobileMenu() {
    document.getElementById('mainNav').classList.toggle('expanded');
}

function cambiarPagina(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.getAttribute('onclick').includes(pageId)) btn.classList.add('active');
    });
    
    const nav = document.getElementById('mainNav');
    if(nav.classList.contains('expanded')) nav.classList.remove('expanded');

    window.scrollTo(0, 0);
    actualizarVistas();
    
    if(pageId === 'horario-page') renderizarHorario();
    if(pageId === 'comparador-page' && typeof actualizarBloqueCompartir === 'function') actualizarBloqueCompartir();
}

function actualizarColorPreview() {
    document.getElementById('colorPreview').style.backgroundColor = document.getElementById('colorMateria').value;
}

function hexToRgba(hex, alpha) {
    let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
