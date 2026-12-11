// =================================================================
// 11. RESPALDO EN LA NUBE (por código de 9 dígitos)
// =================================================================
// Antes esto mandaba `materias` a una sola colección compartida, sin dueño
// ni forma de recuperarla -- cualquiera que le diera "Respaldar" pisaba el
// respaldo de todos los demás, y no había manera de bajarlo de vuelta.
//
// Ahora cada respaldo vive bajo un código de 9 dígitos (tu ID). Guarda todo
// lo que hay que preservar del alumno: malla completa (ya trae estado y
// calificación de cada materia) y horario más reciente. El código se pide
// una sola vez (ventana flotante) y se guarda en localStorage, así que no
// hay que volver a teclearlo cada vez que abres la app -- solo se usa
// quieta y calladamente cada vez que subes o bajas un respaldo.

const CLAVE_CODIGO_RESPALDO = 'codigo_respaldo_udeg';
const REGEX_CODIGO_RESPALDO = /^\d{9}$/;

async function checkBackendStatus() {
    const led = document.getElementById('statusLed');
    try {
        const res = await fetch(`${API_BASE_URL}/api/status`);
        if (!res.ok) throw new Error();
        led.classList.add('on'); led.title = "Servidor en línea";
    } catch (e) {
        led.classList.remove('on'); led.title = "Servidor fuera de línea";
    }
}
setInterval(checkBackendStatus, 10000); checkBackendStatus();

// --- Código de 9 dígitos ---

function obtenerCodigoGuardado() {
    return localStorage.getItem(CLAVE_CODIGO_RESPALDO) || null;
}

function guardarCodigoRespaldo(codigo) {
    localStorage.setItem(CLAVE_CODIGO_RESPALDO, codigo);
    actualizarUiCodigoRespaldo();
}

function cambiarCodigoRespaldo() {
    // La tarjeta de ingreso de código vive en Registro (15-sesion.js).
    if (typeof cambiarCodigoSesion === 'function') { cambiarCodigoSesion(); return; }
    localStorage.removeItem(CLAVE_CODIGO_RESPALDO);
    actualizarUiCodigoRespaldo();
}

function actualizarUiCodigoRespaldo() {
    const texto = document.getElementById('codigoRespaldoTexto');
    if (!texto) return;
    const codigo = obtenerCodigoGuardado();
    if (!codigo) { texto.textContent = 'Sin código configurado'; return; }
    // El nombre sale por default en lugar del puro código; el código
    // queda como dato secundario. Sin nombre, se muestra el código.
    let nombre = null;
    try { nombre = (localStorage.getItem('nombre_qci') || '').trim() || null; } catch (e) {}
    texto.textContent = nombre ? nombre + ' · ' + codigo : 'Código: ' + codigo;
}

/**
 * Devuelve el código ya guardado en localStorage; si no existe, lo pide con
 * una ventana flotante (9 dígitos exactos) y lo deja guardado para la
 * próxima vez. Así solo se pide una vez, no en cada subida/bajada.
 * @returns {Promise<string>}
 */
async function obtenerOPedirCodigo() {
    const guardado = obtenerCodigoGuardado();
    if (guardado && REGEX_CODIGO_RESPALDO.test(guardado)) return guardado;
    const nuevo = await pedirCodigoRespaldo();
    guardarCodigoRespaldo(nuevo);
    return nuevo;
}

/** Ventana flotante para capturar el código de 9 dígitos. */
function pedirCodigoRespaldo() {
    return new Promise((resolve, reject) => {
        cerrarModalCodigo();

        const overlay = document.createElement('div');
        overlay.id = 'modalCodigoOverlay';
        overlay.className = 'modal-overlay';
        overlay.onclick = (e) => {
            if (e.target !== overlay) return;
            cerrarModalCodigo();
            reject(new Error('Captura de código cancelada'));
        };

        overlay.innerHTML = `
            <div class="modal">
                <div class="modal-head">
                    <div>
                        <h3>${pxIcon('key')} Tu código de respaldo</h3>
                        <p>Son 9 dígitos. Es tu identificador personal: úsalo para subir tu progreso y para volver a bajarlo (en este equipo o en cualquier otro). Anótalo, lo vas a necesitar.</p>
                    </div>
                </div>
                <div class="modal-body">
                    <input type="text" id="inputCodigoRespaldo" class="modal-input" inputmode="numeric" pattern="[0-9]*" maxlength="9" placeholder="000000000">
                    <input type="text" id="inputNombreRespaldo" class="modal-input" maxlength="30" placeholder="Tu nombre o apodo (opcional)" style="margin-top:12px;" autocomplete="off">
                    <p id="errorCodigoRespaldo" class="modal-err">Debe ser exactamente 9 dígitos.</p>
                    <button id="btnConfirmarCodigo" class="btn-submit btn-block" style="margin-top:20px;">Continuar</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);

        const input = overlay.querySelector('#inputCodigoRespaldo');
        const inputNombre = overlay.querySelector('#inputNombreRespaldo');
        const error = overlay.querySelector('#errorCodigoRespaldo');
        const boton = overlay.querySelector('#btnConfirmarCodigo');

        input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 9); });
        input.focus();
        // El nombre guardado sale prellenado; si se escribe uno nuevo se
        // guarda al confirmar (vacío: conserva el guardado, no lo borra).
        if (inputNombre) {
            try { inputNombre.value = localStorage.getItem('nombre_qci') || ''; } catch (e) {}
        }

        const confirmar = () => {
            const valor = input.value.trim();
            if (!REGEX_CODIGO_RESPALDO.test(valor)) { error.style.display = 'block'; return; }
            const nombre = inputNombre ? inputNombre.value.trim().slice(0, 30) : '';
            if (nombre) {
                if (typeof guardarNombrePropio === 'function') guardarNombrePropio(nombre);
                else { try { localStorage.setItem('nombre_qci', nombre); } catch (e) {} }
            }
            cerrarModalCodigo();
            resolve(valor);
        };

        boton.onclick = confirmar;
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmar(); });
    });
}

function cerrarModalCodigo() {
    const overlay = document.getElementById('modalCodigoOverlay');
    if (overlay) overlay.remove();
}

// --- Subir respaldo ---
// Envoltorio fino (por compatibilidad) sobre subirRespaldoSilencioso.
// Los botones manuales están ocultos; el respaldo normal es automático.

async function respaldarEnNube() {
    const evt = (typeof event !== 'undefined') ? event : null;
    const btn = evt ? evt.currentTarget : null;
    const originalText = btn ? btn.innerHTML : '';

    let codigo;
    try { codigo = await obtenerOPedirCodigo(); } catch (e) { return; } // el usuario cerró el modal sin escribir nada

    if (btn) { btn.disabled = true; btn.style.opacity = "0.7"; btn.innerHTML = pxIcon('hourglass') + ' Subiendo...'; }

    const ok = await subirRespaldoSilencioso(codigo);

    if (!btn) return;
    if (ok) {
        btn.classList.add('btn-green'); btn.innerHTML = pxIcon('check') + ' ¡Hecho!';
        setTimeout(() => { btn.classList.remove('btn-green', 'btn-danger'); btn.innerHTML = originalText; btn.disabled = false; btn.style.opacity = "1"; }, 2000);
    } else {
        btn.classList.add('btn-danger'); btn.innerHTML = pxIcon('x') + ' Error de red';
        setTimeout(() => { btn.classList.remove('btn-green', 'btn-danger'); btn.innerHTML = originalText; btn.disabled = false; btn.style.opacity = "1"; }, 3000);
    }
}

// --- Bajar respaldo ---
// Envoltorio fino (por compatibilidad) sobre descargarRespaldoPorCodigo.
// Usa confirmArcade y aplicarDatosRespaldo (15-sesion.js).

async function restaurarDesdeNube() {
    const evt = (typeof event !== 'undefined') ? event : null;
    const btn = evt ? evt.currentTarget : null;
    const originalText = btn ? btn.innerHTML : '';

    let codigo;
    try { codigo = await obtenerOPedirCodigo(); } catch (e) { return; }

    if (btn) { btn.disabled = true; btn.style.opacity = "0.7"; btn.innerHTML = pxIcon('hourglass') + ' Buscando...'; }
    const restaurarBoton = () => { if (btn) { btn.disabled = false; btn.style.opacity = "1"; btn.innerHTML = originalText; } };

    try {
        const res = await descargarRespaldoPorCodigo(codigo);

        if (!res.encontrado) {
            showToast('No hay ningún respaldo guardado con ese código todavía. Sube uno primero.', 'info');
            restaurarBoton();
            return;
        }
        const datos = res.datos;
        const fecha = datos.actualizadoEn ? new Date(datos.actualizadoEn).toLocaleString() : 'fecha desconocida';

        const ok = await confirmArcade({
            titulo: 'Restaurar respaldo',
            mensaje: 'Se encontró un respaldo del ' + fecha + '. ¿Reemplazar tu malla y horario actuales con esa información?',
            textoConfirmar: 'Sí, restaurar',
            textoCancelar: 'Cancelar'
        });
        if (!ok) { restaurarBoton(); return; }

        const carrera = aplicarDatosRespaldo(datos);
        await cambiarCatalogoCarrera();
        await asegurarOfertaActual(carrera);

        if (btn) {
            btn.classList.add('btn-green'); btn.innerHTML = pxIcon('check') + ' ¡Listo!';
            setTimeout(() => { btn.classList.remove('btn-green', 'btn-danger'); btn.innerHTML = originalText; btn.disabled = false; btn.style.opacity = "1"; }, 2000);
        }
    } catch (error) {
        showToast('Error de red al buscar el respaldo.', 'error');
        if (btn) {
            btn.classList.add('btn-danger'); btn.innerHTML = pxIcon('x') + ' Error de red';
            setTimeout(() => { btn.classList.remove('btn-green', 'btn-danger'); btn.innerHTML = originalText; btn.disabled = false; btn.style.opacity = "1"; }, 3000);
        }
    }
}

actualizarUiCodigoRespaldo();


// =================================================================
// RESPALDO AUTOMÁTICO (sin botones): 2026-11-27
// Los botones manuales Subir/Bajar están ocultos en la UI; estas
// funciones sin UI son las que usa el resto de la app.
// =================================================================

// Sube el respaldo actual sin tocar la UI. NO llama a guardarDatos ni
// a guardarHorario (sin bucle). Devuelve true si se guardó, false si no.
async function subirRespaldoSilencioso(codigo) {
    codigo = codigo || obtenerCodigoGuardado();
    if (!codigo || !REGEX_CODIGO_RESPALDO.test(codigo)) return false;
    try {
        const respuesta = await fetch(`${API_BASE_URL}/api/respaldo/${codigo}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                carrera: localStorage.getItem('carreraSeleccionada') || '',
                materias: materias,
                horarioActual: horarioActual
            })
        });
        if (!respuesta.ok) throw new Error();
        actualizarEstadoRespaldo('ok');
        return true;
    } catch (e) {
        actualizarEstadoRespaldo('offline');
        return false;
    }
}

// Descarga el respaldo de un código. Devuelve { encontrado: true, datos }
// con 200, { encontrado: false } con 404, y lanza (throw) si no hay red.
// No toca la UI ni los datos locales: quien llama decide qué hacer.
async function descargarRespaldoPorCodigo(codigo) {
    const respuesta = await fetch(`${API_BASE_URL}/api/respaldo/${codigo}`);
    if (respuesta.status === 404) return { encontrado: false };
    if (!respuesta.ok) throw new Error('Error en el servidor');
    const datos = await respuesta.json();
    return { encontrado: true, datos: datos };
}

// --- Motor de respaldo automático con debounce (~2 s) ---

let _respaldoTimer = null;
let _respaldoEnCurso = false;
let _respaldoPendiente = false;

// Se llama desde guardarDatos()/guardarHorario() (01-variables.js).
// Solo hace algo si hay código guardado.
function programarRespaldoAutomatico() {
    if (!obtenerCodigoGuardado()) return;
    clearTimeout(_respaldoTimer);
    _respaldoTimer = setTimeout(ejecutarRespaldoAutomatico, 2000);
}

async function ejecutarRespaldoAutomatico() {
    const codigo = obtenerCodigoGuardado();
    if (!codigo) return;
    if (_respaldoEnCurso) { _respaldoPendiente = true; return; }
    _respaldoEnCurso = true;
    await subirRespaldoSilencioso(codigo);
    _respaldoEnCurso = false;
    if (_respaldoPendiente) { _respaldoPendiente = false; ejecutarRespaldoAutomatico(); }
}

// Actualiza el panel de estado (#lastSync + LED). Silencioso: sin toasts.
function actualizarEstadoRespaldo(estado) {
    const lastSyncTxt = document.getElementById('lastSync');
    const led = document.getElementById('statusLed');
    if (estado === 'ok') {
        if (lastSyncTxt) lastSyncTxt.innerText = 'Último respaldo: ' + new Date().toLocaleTimeString();
        if (led) { led.classList.add('on'); led.title = 'Servidor en línea'; }
    } else {
        if (lastSyncTxt) lastSyncTxt.innerText = 'Sin conexión, se reintentará en el próximo cambio';
        if (led) { led.classList.remove('on'); led.title = 'Servidor fuera de línea'; }
    }
}
