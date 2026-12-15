// =================================================================
// 15. SESIÓN POR CÓDIGO + MALLA RECOMENDADA + OFERTA AUTOMÁTICA
// =================================================================
// Vanilla JS, sin dependencias nuevas. Se carga DESPUÉS de 14-mejoras.js.
// Flujo nuevo (2026-11-27):
//   1. El usuario entra con su código de 9 dígitos (o inventa uno nuevo).
//   2. Si el código existe en Mongo, se cargan su carrera, malla y horario.
//   3. Si no existe, elige carrera (INQU / INDU / INME / LIRH) y se carga la
//      malla recomendada de mallas/:carrera.json + la oferta del ciclo
//      actual, y se crea su primer respaldo.
//   4. Después de cada cambio, guardarDatos()/guardarHorario() programan
//      un respaldo automático silencioso (ver 11-sync-mongodb.js).
// Sin código guardado no hay respaldo automático; la app local sigue
// funcionando igual.

// -----------------------------------------------------------------
// CARRERA ACTUAL
// -----------------------------------------------------------------
function obtenerCarreraActual() {
    const c = localStorage.getItem('carreraSeleccionada') || 'INQU';
    return (typeof CARRERAS_SOPORTADAS !== 'undefined' && CARRERAS_SOPORTADAS.indexOf(c) !== -1) ? c : 'INQU';
}

// -----------------------------------------------------------------
// CICLOS UdeG (2026-11-28: la oferta a descargar depende del mes)
// La distribución es: nov-abr Ciclo A, may-jun Verano, jul-oct Ciclo B.
//   nov-dic -> A del año próximo (ej. nov 2026 => 202710)
//   ene-abr -> A del año en curso (ej. ene 2027 => 202710)
//   may-jun -> Verano del año en curso (ej. may 2027 => 202780)
//   jul-oct -> B del año en curso (ej. ago 2027 => 202720)
// El request al backend sigue mandando el código numérico tal cual
// (202710, 202720, 202780); lo que cambia es solo qué ciclo se pide.
// -----------------------------------------------------------------
function cicloActual(fecha) {
    const f = fecha || new Date();
    const anio = f.getFullYear();
    const mes = f.getMonth() + 1; // 1-12
    if (mes >= 11) return String(anio + 1) + '10'; // nov-dic: A del año próximo
    if (mes >= 7) return String(anio) + '20';      // jul-oct: B del año en curso
    if (mes >= 5) return String(anio) + '80';      // may-jun: Verano del año en curso
    return String(anio) + '10';                     // ene-abr: A del año en curso
}

// Las 3 opciones de la lista desplegable de ciclo, en el orden en que
// se publican en el SIIAU: A, V, B. Son solo 3 por ventana:
//   nov-abr -> el A que viene + el V y el B del año anterior
//              (ej. nov 2026 => 2027A, 2026V, 2026B)
//   may-oct -> el A, el V y el B del año en curso
//              (ej. may 2027 => 2027A, 2027V, 2027B, con V como actual;
//               ago 2027 => 2027A, 2027V, 2027B, con B como actual)
// El Verano del año en curso aparece en mayo, cuando se publica: en
// noviembre todavía no existe (por eso no salía 2027V).
function ciclosDisponibles(fecha) {
    const f = fecha || new Date();
    const anio = f.getFullYear();
    const mes = f.getMonth() + 1; // 1-12
    if (mes >= 11) { // nov-dic: el A del año próximo ya se publicó
        const y = anio + 1;
        return [
            { tipo: 'A', nombre: 'Ciclo A', codigo: String(y) + '10' },
            { tipo: 'V', nombre: 'Verano', codigo: String(anio) + '80' },
            { tipo: 'B', nombre: 'Ciclo B', codigo: String(anio) + '20' }
        ];
    }
    if (mes >= 5) { // may-oct: A, Verano y B del año en curso
        return [
            { tipo: 'A', nombre: 'Ciclo A', codigo: String(anio) + '10' },
            { tipo: 'V', nombre: 'Verano', codigo: String(anio) + '80' },
            { tipo: 'B', nombre: 'Ciclo B', codigo: String(anio) + '20' }
        ];
    }
    // ene-abr: el A del año en curso + el V y el B del año anterior
    return [
        { tipo: 'A', nombre: 'Ciclo A', codigo: String(anio) + '10' },
        { tipo: 'V', nombre: 'Verano', codigo: String(anio - 1) + '80' },
        { tipo: 'B', nombre: 'Ciclo B', codigo: String(anio - 1) + '20' }
    ];
}

// Cómo se muestra un ciclo en pantalla: "202710" => "2027A",
// "202720" => "2027B", "202780" => "2027V". El request no cambia.
function formatearCiclo(codigo) {
    codigo = String(codigo || '');
    const letra = { '10': 'A', '20': 'B', '80': 'V' }[codigo.slice(-2)];
    return letra ? codigo.slice(0, 4) + letra : codigo;
}

// Llena la lista desplegable de ciclo (#apiCiclo) con las 3 opciones
// del momento. El valor de cada opción es el código numérico (es lo
// que se manda en el request); el texto muestra el ciclo en pantalla.
// No pisa la elección del usuario: si el campo ya tiene un valor que
// sigue entre las opciones se conserva; si no, se usa la oferta en
// memoria y si tampoco está, el ciclo actual.
function renderizarOpcionesCiclo() {
    const campo = document.getElementById('apiCiclo');
    if (!campo) return;
    const actual = cicloActual();
    const meta = (typeof leerMetaOferta === 'function') ? leerMetaOferta() : null;
    const opciones = ciclosDisponibles();
    const codigos = opciones.map(function (c) { return c.codigo; });
    let elegido = campo.value;
    if (codigos.indexOf(elegido) === -1) {
        elegido = (meta && meta.ciclo && codigos.indexOf(String(meta.ciclo)) !== -1) ? String(meta.ciclo) : actual;
    }
    campo.innerHTML = opciones.map(function (c) {
        const etiqueta = c.nombre + ' — ' + formatearCiclo(c.codigo) + ' (' + c.codigo + ')' + (c.codigo === actual ? ' · Actual' : '');
        return '<option value="' + c.codigo + '"' + (c.codigo === elegido ? ' selected' : '') + '>' + etiqueta + '</option>';
    }).join('');
    campo.value = elegido;
}

function leerMetaOferta() {
    try { return JSON.parse(localStorage.getItem('oferta_meta_udeg') || 'null'); } catch (e) { return null; }
}

function guardarMetaOferta(ciclo, centro, carrera) {
    localStorage.setItem('oferta_meta_udeg', JSON.stringify({ ciclo: ciclo, centro: centro, carrera: carrera, fecha: new Date().toISOString() }));
}

// -----------------------------------------------------------------
// OFERTA AUTOMÁTICA DEL CICLO ACTUAL
// -----------------------------------------------------------------
let _descargandoOferta = false;

async function descargarOfertaAutomatica(carrera) {
    if (_descargandoOferta) return false;
    _descargandoOferta = true;
    const ciclo = cicloActual();
    const centro = (typeof centroDeCarrera === 'function') ? centroDeCarrera(carrera) : 'D';
    const estado = document.getElementById('estadoOferta');
    const campoCiclo = document.getElementById('apiCiclo');
    const campoCentro = document.getElementById('apiCentro');
    const campoCarrera = document.getElementById('apiCarrera');
    if (campoCiclo) campoCiclo.value = ciclo;
    if (campoCentro) campoCentro.value = centro;
    if (campoCarrera) campoCarrera.value = carrera;
    if (estado) { estado.className = 'estado-msg warn'; estado.innerText = 'Descargando oferta ' + formatearCiclo(ciclo) + ' del SIIAU…'; }
    try {
        const respuesta = await fetch(API_BASE_URL + '/api/extraer-oferta', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ciclo: ciclo, centro: centro, carrera: carrera })
        });
        if (!respuesta.ok) throw new Error('Error en el servidor');
        const datos = await respuesta.json();
        const cantidad = Object.keys(datos).length;
        if (cantidad === 0) throw new Error('Oferta vacía');
        ofertaAcademica = datos;
        localStorage.setItem('oferta_udeg', JSON.stringify(ofertaAcademica));
        guardarMetaOferta(ciclo, centro, carrera);
        if (estado) { estado.className = 'estado-msg ok'; estado.innerText = 'Oferta ' + formatearCiclo(ciclo) + ' lista: ' + cantidad + ' materias.'; }
        if (typeof cargarDatalistOferta === 'function') cargarDatalistOferta();
        if (typeof renderizarHorario === 'function') renderizarHorario();
        if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
        showToast('Oferta ' + formatearCiclo(ciclo) + ' descargada: ' + cantidad + ' materias.', 'ok');
        return true;
    } catch (error) {
        if (estado) { estado.className = 'estado-msg err'; estado.innerText = 'No se pudo descargar la oferta automáticamente. Usa "Extraer oferta" para reintentarlo.'; }
        showToast('No se pudo descargar la oferta ' + formatearCiclo(ciclo) + '. Revisa tu conexión o reintenta en Horarios.', 'error');
        return false;
    } finally {
        _descargandoOferta = false;
    }
}

// Si la oferta en caché ya es la del ciclo y carrera actuales, no hace
// nada (y deja el mensaje de "en memoria"). Si no, la descarga sola.
async function asegurarOfertaActual(carrera) {
    carrera = carrera || obtenerCarreraActual();
    const meta = leerMetaOferta();
    const ciclo = cicloActual();
    const centro = (typeof centroDeCarrera === 'function') ? centroDeCarrera(carrera) : 'D';
    const campoCiclo = document.getElementById('apiCiclo');
    const campoCentro = document.getElementById('apiCentro');
    const campoCarrera = document.getElementById('apiCarrera');
    if (campoCiclo && !campoCiclo.value) campoCiclo.value = ciclo;
    if (campoCentro) campoCentro.value = centro;
    if (campoCarrera && !campoCarrera.value) campoCarrera.value = carrera;
    if (meta && meta.ciclo === ciclo && meta.centro === centro && meta.carrera === carrera && Object.keys(ofertaAcademica).length > 0) {
        const estado = document.getElementById('estadoOferta');
        if (estado) { estado.className = 'estado-msg ok'; estado.innerText = 'Oferta ' + formatearCiclo(ciclo) + ' en memoria lista.'; }
        if (typeof cargarDatalistOferta === 'function') cargarDatalistOferta();
        return true;
    }
    return await descargarOfertaAutomatica(carrera);
}

// -----------------------------------------------------------------
// MALLA RECOMENDADA
// -----------------------------------------------------------------
async function fetchMalla(carrera) {
    try {
        const r = await fetch(API_BASE_URL + '/api/malla/' + carrera);
        if (r.ok) return await r.json();
    } catch (e) { /* sin backend: se intenta el archivo local */ }
    try {
        const r2 = await fetch('mallas/' + carrera + '.json');
        if (r2.ok) return await r2.json();
    } catch (e) { /* sin archivo local */ }
    return null;
}

// Carga la malla recomendada de la carrera. Fusiona por nrcOriginal:
// conserva estado y calificación de las materias que ya tenías.
// Con { reemplazar: true } (cambio de carrera) se descartan las materias
// que no están en la malla nueva; sin él se conservan las manuales.
async function cargarMallaRecomendada(carrera, opts) {
    opts = opts || {};
    const malla = await fetchMalla(carrera);
    if (!Array.isArray(malla) || malla.length === 0) {
        showToast('No se pudo cargar la malla recomendada de ' + carrera + '.', 'error');
        return false;
    }
    const previas = {};
    materias.forEach(function (m) { previas[m.nrcOriginal || m.nrc] = m; });
    let nuevas = malla.map(function (em) {
        const p = previas[em.nrcOriginal];
        return p ? Object.assign({}, em, { estado: p.estado, calificacion: p.calificacion }) : em;
    });
    if (!opts.reemplazar) {
        materias.forEach(function (m) {
            const clave = m.nrcOriginal || m.nrc;
            if (!malla.some(function (em) { return em.nrcOriginal === clave; })) nuevas.push(m);
        });
    }
    materias = nuevas;
    localStorage.setItem('carreraSeleccionada', carrera);
    if (typeof actualizarCreditosCarrera === 'function') actualizarCreditosCarrera(carrera);
    guardarDatos();
    if (typeof sanitizarDatosGuardados === 'function') sanitizarDatosGuardados();
    if (typeof procesarNormatividadYDependencias === 'function') procesarNormatividadYDependencias();
    if (typeof actualizarVistas === 'function') actualizarVistas();
    if (typeof renderizarHorario === 'function') renderizarHorario();
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
    showToast('Malla recomendada de ' + carrera + ' cargada: ' + malla.length + ' materias.', 'ok');
    return true;
}

// Cambia de carrera: catálogo + malla recomendada + oferta del ciclo.
// Si ya tienes malla de otra carrera, pide confirmación antes de cambiar.
async function seleccionarCarrera(carrera) {
    if (typeof CARRERAS_SOPORTADAS !== 'undefined' && CARRERAS_SOPORTADAS.indexOf(carrera) === -1) return false;
    const actual = obtenerCarreraActual();
    const sel = document.getElementById('selectorCarrera');
    if (sel) sel.value = carrera;
    if (actual !== carrera && materias.length > 0) {
        const ok = await confirmArcade({
            titulo: 'Cambiar de carrera',
            mensaje: 'Tu malla actual es de ' + actual + '. Al cambiar a ' + carrera + ' se cargará su malla recomendada y se conservará el avance de las materias que coincidan. ¿Continuar?',
            textoConfirmar: 'Sí, cambiar',
            textoCancelar: 'Cancelar'
        });
        if (!ok) { if (sel) sel.value = actual; return false; }
        await cambiarCatalogoCarrera();
        await cargarMallaRecomendada(carrera, { reemplazar: true });
    } else {
        await cambiarCatalogoCarrera();
        if (materias.length === 0) {
            await cargarMallaRecomendada(carrera);
        } else {
            localStorage.setItem('carreraSeleccionada', carrera);
            if (typeof actualizarCreditosCarrera === 'function') actualizarCreditosCarrera(carrera);
            if (typeof actualizarVistas === 'function') actualizarVistas();
        }
    }
    // Nombre/apodo del registro: se pide junto con la carrera. Si el
    // campo trae algo se guarda (misma clave que el login y el compartir);
    // vacío conserva el guardado. Después se refresca la sesión para que
    // el nombre salga por default en lugar del código.
    const inputNombreRegistro = document.getElementById('inputNombreRegistro');
    if (inputNombreRegistro) guardarNombrePropio(inputNombreRegistro.value);
    actualizarEstadoSesion();
    ocultarBloqueCarrera();
    await asegurarOfertaActual(carrera);
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
    return true;
}

function mostrarBloqueCarrera() {
    const b = document.getElementById('bloqueCarrera');
    if (b) { b.style.display = 'block'; b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    // El nombre guardado (puesto al ingresar el código o antes) sale
    // prellenado en el registro; si no hay, el campo queda vacío.
    const inputNombre = document.getElementById('inputNombreRegistro');
    if (inputNombre) inputNombre.value = obtenerNombrePropio() || '';
}

function ocultarBloqueCarrera() {
    const b = document.getElementById('bloqueCarrera');
    if (b) b.style.display = 'none';
}

// Abre el registro manual (details cerrado) y hace scroll al formulario.
// Lo usa el botón "Registrar" del paso 2 de la tarjeta de inicio.
function abrirRegistroManual() {
    const det = document.getElementById('detallesManual');
    if (det) det.open = true;
    const form = document.querySelector('.formulario');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Botón "Cargar malla recomendada" del bloque de carrera (nuevo usuario
// o cambio de carrera). Tras cargar, el respaldo automático guarda el
// primer respaldo con el código ya guardado.
async function cargarMallaDesdeBloque() {
    const sel = document.getElementById('selectorCarrera');
    const carrera = sel ? sel.value : obtenerCarreraActual();
    await seleccionarCarrera(carrera);
}

// -----------------------------------------------------------------
// APLICAR UN RESPALDO DESCARGADO (compartido por ingresarCodigo y
// por restaurarDesdeNube). Devuelve la carrera aplicada.
// -----------------------------------------------------------------
function aplicarDatosRespaldo(datos) {
    const carrera = (datos.carrera && CARRERAS_SOPORTADAS.indexOf(datos.carrera) !== -1)
        ? datos.carrera : obtenerCarreraActual();
    materias = Array.isArray(datos.materias) ? datos.materias : [];
    horarioActual = Array.isArray(datos.horarioActual) ? datos.horarioActual : [];
    localStorage.setItem('carreraSeleccionada', carrera);
    if (typeof actualizarCreditosCarrera === 'function') actualizarCreditosCarrera(carrera);
    const sel = document.getElementById('selectorCarrera');
    if (sel) sel.value = carrera;
    guardarDatos();
    guardarHorario();
    if (typeof sanitizarDatosGuardados === 'function') sanitizarDatosGuardados();
    if (typeof procesarNormatividadYDependencias === 'function') procesarNormatividadYDependencias();
    if (typeof actualizarVistas === 'function') actualizarVistas();
    if (typeof renderizarHorario === 'function') renderizarHorario();
    if (typeof actualizarOnboarding === 'function') actualizarOnboarding();
    return carrera;
}

// -----------------------------------------------------------------
// SESIÓN POR CÓDIGO
// -----------------------------------------------------------------
// Nombre/apodo del alumno: pertenece a la persona, no al código. Vive
// en localStorage con la misma clave 'nombre_qci' que usa el bloque
// "Comparte tu horario" del Comparador, así que el nombre puesto al
// iniciar sesión es el que sale por default al compartir. Cambiar de
// código o cerrar sesión no lo borra.
const CLAVE_NOMBRE_QCI = 'nombre_qci';
const MAX_NOMBRE_QCI = 30;

function obtenerNombrePropio() {
    try { return (localStorage.getItem(CLAVE_NOMBRE_QCI) || '').trim() || null; } catch (e) { return null; }
}

// Guarda el nombre recortado (máx 30). Si viene vacío, conserva el
// guardado: no lo borra. Devuelve el nombre guardado o null.
function guardarNombrePropio(nombre) {
    const limpio = String(nombre || '').trim().slice(0, MAX_NOMBRE_QCI);
    if (!limpio) return obtenerNombrePropio();
    try { localStorage.setItem(CLAVE_NOMBRE_QCI, limpio); } catch (e) {}
    return limpio;
}

function actualizarEstadoSesion() {
    const codigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    const nombre = obtenerNombrePropio();
    const tarjeta = document.getElementById('tarjetaCodigo');
    const sesion = document.getElementById('sesionActiva');
    const texto = document.getElementById('codigoSesionTexto');
    const detalle = document.getElementById('codigoSesionDetalle');
    const inputNombre = document.getElementById('inputNombreSesion');
    const inputNombreActiva = document.getElementById('inputNombreSesionActiva');
    if (codigo) {
        if (tarjeta) tarjeta.style.display = 'none';
        if (sesion) sesion.style.display = 'block';
        // El nombre sale por default en lugar del puro código; el código
        // queda como dato secundario. Sin nombre, se muestra el código.
        if (texto) texto.textContent = nombre ? 'Sesión: ' + nombre : 'Sesión: código ' + codigo;
        if (detalle) {
            detalle.style.display = nombre ? 'block' : 'none';
            if (nombre) detalle.textContent = 'Código: ' + codigo;
        }
        if (inputNombreActiva) inputNombreActiva.value = nombre || '';
    } else {
        if (tarjeta) tarjeta.style.display = 'block';
        if (sesion) sesion.style.display = 'none';
        // Al volver a pedir el código, el nombre guardado sale prellenado.
        if (inputNombre) inputNombre.value = nombre || '';
    }
    if (typeof actualizarUiCodigoRespaldo === 'function') actualizarUiCodigoRespaldo();
}

// Cambia el nombre/apodo desde la tarjeta de sesión activa. Vacío:
// no borra el guardado, solo avisa.
function guardarNombreDesdeSesion() {
    const input = document.getElementById('inputNombreSesionActiva');
    const nombre = input ? input.value.trim().slice(0, MAX_NOMBRE_QCI) : '';
    if (!nombre) { showToast('Escribe tu nombre o apodo.', 'error'); return; }
    guardarNombrePropio(nombre);
    actualizarEstadoSesion();
    showToast('Nombre guardado: ' + nombre, 'ok');
}

function mostrarTarjetaCodigo() {
    const input = document.getElementById('inputCodigoSesion');
    if (input) input.value = '';
    actualizarEstadoSesion();
    const tarjeta = document.getElementById('tarjetaCodigo');
    if (tarjeta) tarjeta.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Limpia el código guardado y vuelve a mostrar la tarjeta de ingreso,
// sin borrar la malla ni el horario locales.
function cambiarCodigoSesion() {
    localStorage.removeItem(CLAVE_CODIGO_RESPALDO);
    actualizarEstadoSesion();
    mostrarTarjetaCodigo();
    showToast('Código eliminado de este equipo. Ingresa otro código para continuar.', 'info');
}

// Flujo principal de Registro: 9 dígitos -> GET /api/respaldo/:codigo.
// 200: carga todo. 404: usuario nuevo -> elige carrera y se carga su malla.
// Sin red: se guarda el código, se muestra la carrera y el respaldo queda pendiente.
async function ingresarCodigo() {
    const input = document.getElementById('inputCodigoSesion');
    const inputNombre = document.getElementById('inputNombreSesion');
    const err = document.getElementById('errorCodigoSesion');
    const btn = document.getElementById('btnIngresarCodigo');
    const codigo = input ? input.value.trim() : '';
    if (!/^\d{9}$/.test(codigo)) {
        if (err) err.style.display = 'block';
        showToast('El código debe tener exactamente 9 dígitos.', 'error');
        return;
    }
    if (err) err.style.display = 'none';
    // El nombre se guarda al ingresar, con el código: si viene vacío se
    // conserva el guardado (guardarNombrePropio no borra). Así queda por
    // default para compartir aunque no haya conexión en este momento.
    if (inputNombre) guardarNombrePropio(inputNombre.value);
    if (btn) { btn.disabled = true; btn.textContent = 'Buscando…'; }
    let res;
    try {
        res = await descargarRespaldoPorCodigo(codigo);
    } catch (e) {
        if (btn) { btn.disabled = false; btn.textContent = 'Ingresar'; }
        guardarCodigoRespaldo(codigo);
        actualizarEstadoSesion();
        mostrarBloqueCarrera();
        showToast('Sin conexión con el servidor. Elige tu carrera y carga la malla localmente; el respaldo quedará pendiente.', 'error');
        return;
    }
    if (btn) { btn.disabled = false; btn.textContent = 'Ingresar'; }
    if (res.encontrado) {
        const datos = res.datos;
        const carrera = aplicarDatosRespaldo(datos);
        guardarCodigoRespaldo(codigo);
        await cambiarCatalogoCarrera();
        actualizarEstadoSesion();
        const fecha = datos.actualizadoEn ? new Date(datos.actualizadoEn).toLocaleString() : 'fecha desconocida';
        showToast('Respaldo del ' + fecha + ' cargado. Bienvenido de vuelta.', 'ok');
        await asegurarOfertaActual(carrera);
    } else {
        guardarCodigoRespaldo(codigo);
        actualizarEstadoSesion();
        mostrarBloqueCarrera();
        showToast('Código nuevo. Elige tu carrera para cargar su malla recomendada.', 'info');
    }
}

// -----------------------------------------------------------------
// INICIO: sesión + catálogo + oferta automática
// -----------------------------------------------------------------
async function inicializarSesionYOferta() {
    let carrera = obtenerCarreraActual();
    if (typeof actualizarCreditosCarrera === 'function') actualizarCreditosCarrera(carrera);
    const sel = document.getElementById('selectorCarrera');
    if (sel) sel.value = carrera;
    try { await cambiarCatalogoCarrera(); } catch (e) { /* el catálogo se reintenta al cambiar de carrera */ }
    actualizarEstadoSesion();
    const codigo = (typeof obtenerCodigoGuardado === 'function') ? obtenerCodigoGuardado() : null;
    // Código guardado pero malla local vacía (otro equipo o datos borrados):
    // intenta recuperar la nube en silencio, sin pedir confirmación.
    if (codigo && materias.length === 0) {
        try {
            const res = await descargarRespaldoPorCodigo(codigo);
            if (res.encontrado) {
                carrera = aplicarDatosRespaldo(res.datos);
                const s2 = document.getElementById('selectorCarrera');
                if (s2) s2.value = carrera;
                await cambiarCatalogoCarrera();
                actualizarEstadoSesion();
                showToast('Tu respaldo en la nube se cargó automáticamente.', 'ok');
            }
        } catch (e) { /* sin conexión: se sigue con la malla local vacía */ }
    }
    return carrera;
}
