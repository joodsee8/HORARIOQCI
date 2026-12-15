// =================================================================
// 1. VARIABLES GLOBALES Y ALMACENAMIENTO
// =================================================================

// URL del backend en Render. Está en UN SOLO lugar a propósito: si vuelves
// a renombrar el servicio de Render (como pasó de "generador-horarios-cucei"
// a "horarioqci"), solo hay que cambiar esta línea, no buscar en 6 archivos.
const API_BASE_URL = 'https://horarioqci.onrender.com';

let materias = JSON.parse(localStorage.getItem('malla_udeg')) || [];
let horarioActual = JSON.parse(localStorage.getItem('horario_udeg')) || [];
let ofertaAcademica = JSON.parse(localStorage.getItem('oferta_udeg')) || {};

let cursosGenerador = []; 
let todosLosResultados = [];
let resultadosMostrados = 0;

const DIAS_LETRA = ['L', 'M', 'I', 'J', 'V', 'S'];
const DIAS_NOMBRE = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// --- Claves "comodín" de materias optativas ---
// No son claves reales del SIIAU: representan un espacio en la malla que el
// alumno llena con la optativa real que decida cursar. Por eso: (a) se
// pueden repetir en la malla del alumno (agregarMateria las auto-numera,
// ej. OAINQU, OAINQU-2...), y (b) al agendar el semestre en el Generador se
// pregunta por la clave real de la oferta en vez de buscarlas directo.
const CLAVES_OPTATIVAS = {
    INQU: [
        { clave: 'OAINQU', nombre: 'Optativa Abierta' },
        { clave: 'OTINQU', nombre: 'Optativa de Tecnología' },
        { clave: 'ESINQU', nombre: 'Especializante Selectiva' }
    ],
    INME: [
        { clave: 'OAINME', nombre: 'Optativa Abierta' }
    ],
    INDU: [
        { clave: 'OAINDU', nombre: 'Optativa Abierta' },
        { clave: 'OMINDU', nombre: 'Optativa de Movilidad' }
    ],
    LIRH: [
        { clave: 'OALIRH', nombre: 'Optativa Abierta' },
        { clave: 'ESLIRH', nombre: 'Especializante Selectiva' },
        { clave: 'FILIRH', nombre: 'Formación Integral' }
    ]
};

/** Regresa {clave, nombre} si la clave (sin sufijo de repetición) es una optativa comodín, o null. */
function obtenerInfoOptativa(clave) {
    const base = (clave || '').split('-')[0]; // quita el "-2", "-3"... del auto-numerado
    for (const carrera in CLAVES_OPTATIVAS) {
        const encontrada = CLAVES_OPTATIVAS[carrera].find(o => o.clave === base);
        if (encontrada) return encontrada;
    }
    return null;
}

function esClaveOptativa(clave) {
    return !!obtenerInfoOptativa(clave);
}

// Créditos totales por carrera (del plan oficial de cada una).
// INQU 418 (368 tronco + 20 prácticas + 30 optativas, plan oficial 2017B),
// INDU 437 (total oficial del plan) e INME 447 (total oficial del plan).
// La malla JSON trae 388/457/468; INDU incluye sus 8 optativas del mapa oficial
// e INME sus 3 optativas.
// LIRH (Lic. en Recursos Humanos, CUCEA) 388 (total oficial del plan); su
// malla JSON suma 386 e incluye Formación Integral (4) y V2455 (0 créditos).
const CREDITOS_POR_CARRERA = { INQU: 418, INDU: 437, INME: 447, LIRH: 388 };
const CARRERAS_SOPORTADAS = ['INQU', 'INDU', 'INME', 'LIRH'];
// Centro universitario de cada carrera en el SIIAU: CUCEI = 'D', CUCEA = 'C'.
// La oferta y los cupos se descargan del centro de la carrera elegida.
const CENTRO_POR_CARRERA = { INQU: 'D', INDU: 'D', INME: 'D', LIRH: 'C' };
function centroDeCarrera(carrera) { return CENTRO_POR_CARRERA[carrera] || 'D'; }
// I5665 = Prácticas Profesionales de LIRH: no se agenda como grupo normal.
const NRC_ESPECIALES = ['SSINQU', 'SSINDU', 'SSINME', 'SSLIRH', 'IA896', 'I5665'];
let CREDITOS_TOTALES = CREDITOS_POR_CARRERA.INQU;

// Actualiza el total de créditos según la carrera activa.
// Se llama al cargar y al cambiar de carrera.
function actualizarCreditosCarrera(carrera) {
    const total = CREDITOS_POR_CARRERA[carrera] || 418;
    CREDITOS_TOTALES = total;
}
let editandoNRC = null;

function guardarDatos() {
    localStorage.setItem('malla_udeg', JSON.stringify(materias));
    // Respaldo automático (silencioso, con debounce) si hay código guardado.
    if (typeof programarRespaldoAutomatico === 'function') programarRespaldoAutomatico();
}
function guardarHorario() {
    localStorage.setItem('horario_udeg', JSON.stringify(horarioActual));
    if (typeof programarRespaldoAutomatico === 'function') programarRespaldoAutomatico();
}

// =================================================================
// ICONOS PIXEL ART
// Cada icono es una cuadrícula de texto (X = píxel). pxIcon() la convierte en un
// <svg> con bordes nítidos y color = currentColor, así que hereda el color del texto.
//   - En JS:   pxIcon('star')
//   - En HTML: <span data-pxi="star"></span>  (se rellena solo al cargar la página)
// =================================================================
const PX_ICONS = {
 "grid": [
  "XXXXX..XXXXX",
  "X...X..X...X",
  "X.X.X..X.X.X",
  "X...X..X...X",
  "XXXXX..XXXXX",
  "............",
  "............",
  "XXXXX..XXXXX",
  "X...X..X...X",
  "X.X.X..X.X.X",
  "X...X..X...X",
  "XXXXX..XXXXX"
 ],
 "calendar": [
  "..XX....XX..",
  "XXXXXXXXXXXX",
  "X..........X",
  "XXXXXXXXXXXX",
  "X.XX.XX.XX.X",
  "X.XX.XX.XX.X",
  "X..........X",
  "X.XX.XX.XX.X",
  "X.XX.XX.XX.X",
  "X..........X",
  "XXXXXXXXXXXX"
 ],
 "bolt": [
  ".....XXXXXX.",
  "....XXXXXX..",
  "...XXXXX....",
  "..XXXXX.....",
  ".XXXXXXXXX..",
  "..XXXXXXXX..",
  ".......XXX..",
  "......XXX...",
  ".....XXX....",
  "....XXX.....",
  "...XXX......",
  "...XX......."
 ],
 "compare": [
  "XXXXX..XXXXX",
  "X...X..X...X",
  "X.XXX..XXX.X",
  "X...X..X...X",
  "X.XXX..XXX.X",
  "X...X..X...X",
  "X.XXX..XXX.X",
  "X...X..X...X",
  "XXXXX..XXXXX"
 ],
 "menu": [
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
  "............",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
  "............",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX"
 ],
 "plus": [
  ".....XX.....",
  ".....XX.....",
  ".....XX.....",
  ".....XX.....",
  ".....XX.....",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
  ".....XX.....",
  ".....XX.....",
  ".....XX.....",
  ".....XX.....",
  ".....XX....."
 ],
 "list": [
  "XX.XXXXXXXXX",
  "XX.XXXXXXXXX",
  "............",
  "XX.XXXXXXXXX",
  "XX.XXXXXXXXX",
  "............",
  "XX.XXXXXXXXX",
  "XX.XXXXXXXXX"
 ],
 "star": [
  "....X....",
  "....X....",
  "...XXX...",
  "XXXXXXXXX",
  ".XXXXXXX.",
  "..XXXXX..",
  ".XXXXXXX.",
  ".XXX.XXX.",
  ".XX...XX."
 ],
 "check": [
  "..........XX",
  ".........XX.",
  "........XX..",
  "XX.....XX...",
  ".XX...XX....",
  "..XX.XX.....",
  "...XXX......",
  "....X......."
 ],
 "x": [
  "XX.....XX",
  "XXX...XXX",
  ".XXX.XXX.",
  "..XXXXX..",
  "...XXX...",
  "..XXXXX..",
  ".XXX.XXX.",
  "XXX...XXX",
  "XX.....XX"
 ],
 "swap": [
  "........X...",
  "........XX..",
  "XXXXXXXXXXX.",
  "........XX..",
  "........X...",
  "............",
  "....X.......",
  "...XX.......",
  ".XXXXXXXXXXX",
  "...XX.......",
  "....X......."
 ],
 "download": [
  "....XX....",
  "....XX....",
  "....XX....",
  "XXX.XX.XXX",
  ".XXXXXXXX.",
  "..XXXXXX..",
  "...XXXX...",
  "....XX....",
  "..........",
  "XXXXXXXXXX"
 ],
 "cloud": [
  "...XXXX.....",
  "..XXXXXX.XX.",
  ".XXXXXXXXXXX",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
  ".XXXXXXXXXX."
 ],
 "warn": [
  ".....X.....",
  "....XXX....",
  "...XXXXX...",
  "...XX.XX...",
  "..XXX.XXX..",
  "..XXX.XXX..",
  ".XXXXXXXXX.",
  ".XXXX.XXXX.",
  "XXXXXXXXXXX"
 ],
 "info": [
  "...X...",
  ".......",
  "...X...",
  "...X...",
  "...X...",
  "...X...",
  "...X...",
  "...X...",
  "...X..."
 ],
 "key": [
  ".XXXX.......",
  "XX..XX......",
  "XX..XXXXXXXX",
  "XX..XX..X.XX",
  ".XXXX...X.X."
 ],
 "cap": [
  ".....XX.....",
  "...XXXXXX...",
  ".XXXXXXXXXX.",
  "XXXXXXXXXXXX",
  ".XXXXXXXXXX.",
  "...XX..XX...",
  "...XXXXXX..."
 ],
 "spark": [
  "....X....",
  "....X....",
  "...XXX...",
  "..XXXXX..",
  "XXXXXXXXX",
  "..XXXXX..",
  "...XXX...",
  "....X....",
  "....X...."
 ],
 "hourglass": [
  "XXXXXXX",
  ".XXXXX.",
  "..XXX..",
  "...X...",
  "...X...",
  "..X.X..",
  ".X...X.",
  "XXXXXXX"
 ],
 "coin": [
  "..XXXXXX..",
  ".XXXXXXXX.",
  "XXX....XXX",
  "XX..XX..XX",
  "XX.XXXX.XX",
  "XX.XXXX.XX",
  "XX..XX..XX",
  "XXX....XXX",
  ".XXXXXXXX.",
  "..XXXXXX.."
 ],
 "dropdown": [
  "XXXXXXX",
  ".XXXXX.",
  "..XXX..",
  "...X..."
 ],
 "play": [
  "XX......",
  "XXXX....",
  "XXXXXX..",
  "XXXXXXXX",
  "XXXXXX..",
  "XXXX....",
  "XX......"
 ],
 "chev": [
  "XX....",
  "XXXX..",
  ".XXXX.",
  "..XXXX",
  "..XXXX",
  ".XXXX.",
  "XXXX..",
  "XX...."
 ],
 "sun": [
  "X...X...X",
  ".X..X..X.",
  "..XXXXX..",
  "..XXXXX..",
  "XXXXXXXXX",
  "..XXXXX..",
  "..XXXXX..",
  ".X..X..X.",
  "X...X...X"
 ],
 "moon": [
  "...XXXX..",
  "..XXXXXX.",
  "..XXXX...",
  "..XXX....",
  "..XXX....",
  "..XXXX...",
  "..XXXXXX.",
  "...XXXX.."
 ],
 "terminal": [
  "XX......",
  ".XX.....",
  "..XX....",
  "...XX...",
  "..XX....",
  ".XX.....",
  "XX......",
  "........",
  "XXXXXX.."
 ],
 "window": [
  "XXXXXXXXX",
  "X.......X",
  "XXXXXXXXX",
  "X.......X",
  "X.......X",
  "X.......X",
  "X.......X",
  "XXXXXXXXX"
 ]
};

function pxIcon(nombre, clase = '') {
    const filas = PX_ICONS[nombre];
    if (!filas) return '';
    const alto = filas.length;
    const ancho = Math.max(...filas.map(f => f.length));
    let d = '';
    filas.forEach((fila, y) => {
        let x = 0;
        while (x < fila.length) {
            if (fila[x] === 'X') {
                const ini = x;
                while (x < fila.length && fila[x] === 'X') x++;
                d += `M${ini} ${y}h${x - ini}v1h-${x - ini}z`;
            } else { x++; }
        }
    });
    return `<svg class="pxi ${clase}" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path fill="currentColor" d="${d}"/></svg>`;
}

function hidratarIconosPx(raiz = document) {
    raiz.querySelectorAll('[data-pxi]').forEach(el => { el.innerHTML = pxIcon(el.dataset.pxi); });
}
hidratarIconosPx();
