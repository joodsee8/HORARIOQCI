import express from 'express';
import cors from 'cors';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose'; 
import 'dotenv/config'; 
import { PerfilModel } from './Perfil.js';
import { CompartidoModel } from './Compartido.js';
import fs from 'fs';

const app = express();
const PUERTO = 3000;

// Permisos abiertos para que el navegador no llore
app.use(cors());
app.use(express.json({ limit: '2mb' })); // la malla completa puede pesar más que el default de express

// Conexión a Base de Datos
mongoose.connect(process.env.MONGO_URI as string)
    .then(() => console.log('Base de Datos MongoDB ejecutandose'))
    .catch((err) => console.error('Error conectando a Mongo:', err));


// --- RUTA 1: STATUS DEL LED ---
app.get('/api/status', (req, res) => {
    res.json({ status: "vivo" });
});


const REGEX_CODIGO = /^\d{9}$/;

// --- RUTA 2: SUBIR RESPALDO (malla + horario + carrera) asociado a un código de 9 dígitos ---
// Upsert: si el código ya existía, reemplaza su respaldo; si no, lo crea.
app.post('/api/respaldo/:codigo', async (req, res) => {
    const { codigo } = req.params;

    if (!REGEX_CODIGO.test(codigo)) {
        return res.status(400).json({ error: "El código debe ser exactamente 9 dígitos." });
    }

    try {
        const { carrera, materias, horarioActual } = req.body;

        const perfil = await PerfilModel.findOneAndUpdate(
            { codigo },
            {
                codigo,
                carrera: carrera || '',
                materias: materias || [],
                horarioActual: horarioActual || [],
                actualizadoEn: new Date()
            },
            { upsert: true, new: true }
        );

        console.log(`[Respaldo] Código ${codigo}: ${(materias || []).length} materia(s) guardadas.`);
        res.json({ mensaje: "Respaldo guardado en la nube con éxito", actualizadoEn: perfil.actualizadoEn });
    } catch (error) {
        console.error("Error al guardar respaldo:", error);
        res.status(500).json({ error: "No se pudo guardar en la base de datos" });
    }
});

// --- RUTA 3: BAJAR RESPALDO por código de 9 dígitos ---
app.get('/api/respaldo/:codigo', async (req, res) => {
    const { codigo } = req.params;

    if (!REGEX_CODIGO.test(codigo)) {
        return res.status(400).json({ error: "El código debe ser exactamente 9 dígitos." });
    }

    try {
        const perfil = await PerfilModel.findOne({ codigo });
        if (!perfil) {
            return res.status(404).json({ error: "No existe ningún respaldo con ese código." });
        }

        res.json({
            carrera: perfil.carrera,
            materias: perfil.materias,
            horarioActual: perfil.horarioActual,
            actualizadoEn: perfil.actualizadoEn
        });
    } catch (error) {
        console.error("Error al leer respaldo:", error);
        res.status(500).json({ error: "No se pudo leer la base de datos" });
    }
});


// --- RUTA: COMPARTIR HORARIO DENTRO DE LA APP ---
// Registra que el código `de` compartió su horario con el código `para`,
// con el nombre/apodo que `de` escribió. Un registro por pareja: si ya
// existía, actualiza nombre y fecha. El horario no se guarda aquí.
app.post('/api/compartir', async (req, res) => {
    const { de, para, nombre } = req.body || {};

    if (!REGEX_CODIGO.test(String(de || '')) || !REGEX_CODIGO.test(String(para || ''))) {
        return res.status(400).json({ error: 'Los códigos deben ser exactamente 9 dígitos.' });
    }
    if (de === para) {
        return res.status(400).json({ error: 'No puedes compartir tu horario contigo mismo.' });
    }
    const nombreLimpio = String(nombre || '').trim();
    if (!nombreLimpio) {
        return res.status(400).json({ error: 'Escribe tu nombre o apodo para que tu compañero sepa de quién es.' });
    }
    if (nombreLimpio.length > 30) {
        return res.status(400).json({ error: 'El nombre o apodo debe tener 30 caracteres como máximo.' });
    }

    try {
        await CompartidoModel.findOneAndUpdate(
            { de: de, para: para },
            { de: de, para: para, nombre: nombreLimpio, actualizadoEn: new Date() },
            { upsert: true, new: true }
        );
        res.json({ mensaje: 'Horario compartido en la app' });
    } catch (error) {
        console.error('Error al compartir horario:', error);
        res.status(500).json({ error: 'No se pudo guardar en la base de datos' });
    }
});

// --- RUTA: QUIÉNES ME COMPARTIERON SU HORARIO ---
// Devuelve solo quién compartió (código, nombre y fecha), más recientes
// primero. El horario se lee aparte con GET /api/respaldo/:codigo cuando
// el compañero toca un compartido en el Comparador.
app.get('/api/compartir/:codigo', async (req, res) => {
    const { codigo } = req.params;

    if (!REGEX_CODIGO.test(codigo)) {
        return res.status(400).json({ error: 'El código debe ser exactamente 9 dígitos.' });
    }

    try {
        const lista = await CompartidoModel.find({ para: codigo }).sort({ actualizadoEn: -1 }).lean();
        res.json(lista.map(function (c) {
            return { de: c.de, nombre: c.nombre, actualizadoEn: c.actualizadoEn };
        }));
    } catch (error) {
        console.error('Error al leer compartidos:', error);
        res.status(500).json({ error: 'No se pudo leer la base de datos' });
    }
});


// --- RUTA 3: EXTRAER OFERTA SIIAU ---
app.post('/api/extraer-oferta', async (req, res) => {
    const { ciclo, centro, carrera } = req.body;
    console.log(`\n[API] Recibí petición para: ${carrera} en ${centro} (${ciclo})`);

    const url = 'http://consulta.siiau.udg.mx/wco/sspseca.consulta_oferta';
    const formData = new URLSearchParams();
    formData.append('ciclop', ciclo);
    formData.append('cup', centro);
    formData.append('majrp', carrera);
    formData.append('crsep', '');
    formData.append('materiap', '');
    formData.append('horaip', '');
    formData.append('horafp', '');
    formData.append('edifp', '');
    formData.append('aulap', '');
    formData.append('ordenp', '0');
    formData.append('mostrarp', '2000'); // CUCEA (LIRH) pasa de 500 grupos: con 500 la oferta salía truncada

    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData.toString(),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });

        const buffer = await response.arrayBuffer();
        const decoder = new TextDecoder('iso-8859-1');
        const html = decoder.decode(buffer);
        
        const $ = cheerio.load(html);
        const ofertaJSON: { [nrc: string]: any } = {};

        $('table[border="1"] > tbody > tr').each((i, row) => {
            const celdas = $(row).children('td');
            if (celdas.length >= 8) {
                const nrc = $(celdas[0]).text().trim();
                const clave = $(celdas[1]).text().trim();
                const materia = $(celdas[2]).text().trim();
                
                if (/^\d+$/.test(nrc)) {
                    let profesor = "Por definir";
                    const profCell = $(celdas[8]).find('td.tdprofesor').eq(1).text().trim();
                    if (profCell && profCell.length > 2) profesor = profCell;

                    const horarios: any[] = [];
                    $(celdas[7]).find('table tr').each((j, filaHorario) => {
                        const colsHorario = $(filaHorario).find('td');
                        if (colsHorario.length >= 5) {
                            const horasStr = $(colsHorario[1]).text().trim();
                            const diasStr = $(colsHorario[2]).text().trim();
                            const edificio = $(colsHorario[3]).text().trim();
                            const aula = $(colsHorario[4]).text().trim();

                            if (horasStr.includes('-')) {
                                const partesHora = horasStr.split('-');
                                const horaInicio = partesHora[0].replace(/(\d{2})(\d{2})/, '$1:$2');
                                const horaFin = partesHora[1].replace(/(\d{2})(\d{2})/, '$1:$2');
                                const mapaDias = ['L', 'M', 'I', 'J', 'V', 'S'];
                                const diasLimpios = diasStr.replace(/\s+/g, '');
                                
                                for (let k = 0; k < diasLimpios.length && k < mapaDias.length; k++) {
                                    if (diasLimpios[k] !== '.') {
                                        horarios.push({ dia: mapaDias[k], inicio: horaInicio, fin: horaFin, edificio: edificio, aula: aula });
                                    }
                                }
                            }
                        }
                    });
                    ofertaJSON[nrc] = { clave, materia, profesor, horarios };
                }
            }
        });

        console.log(`[API] ¡Éxito! Se enviarán ${Object.keys(ofertaJSON).length} materias al frontend.`);
        res.json(ofertaJSON);
    } catch (error) {
        console.error("[API] Error interno:", error);
        res.status(500).json({ error: "No se pudo conectar con el SIIAU" });
    }
});

// --- RUTA 4: LEER CATÁLOGOS JSON EXTERNOS ---
app.get('/api/catalogo/:carrera', (req, res) => {
    const carrera = req.params.carrera;
    const rutaArchivo = `./catalogos/${carrera}.json`;

    if (fs.existsSync(rutaArchivo)) {
        const archivo = fs.readFileSync(rutaArchivo, 'utf-8');
        res.json(JSON.parse(archivo));
    } else {
        res.status(404).json({ error: "No se encontró el catálogo de esta carrera" });
    }
});

// --- RUTA 4b: LEER MALLA CURRICULAR YA ARMADA (por carrera) ---
// Carpeta separada de "catalogos" a propósito: el catálogo es el diccionario
// de "todas las materias" (para el autocompletado); esto es la malla ya
// puesta semestre por semestre, lista para cargarse tal cual en la malla del
// alumno. Mismo formato que ya usa "Restaurar desde JSON" en el frontend
// (un arreglo de materias).
app.get('/api/malla/:carrera', (req, res) => {
    const carrera = req.params.carrera;
    if (!['INQU', 'INDU', 'INME', 'LIRH'].includes(carrera)) {
        return res.status(404).json({ error: "Carrera no soportada" });
    }
    const rutaArchivo = `./mallas/${carrera}.json`;

    if (fs.existsSync(rutaArchivo)) {
        const archivo = fs.readFileSync(rutaArchivo, 'utf-8');
        res.json(JSON.parse(archivo));
    } else {
        res.status(404).json({ error: "No se encontró la malla curricular de esta carrera" });
    }
});

// --- RUTA 5: CUPOS EN VIVO (usando la misma página donde se busca la oferta) ---
// Reutiliza sspseca.consulta_oferta, el endpoint que SÍ funciona. Solo lee las
// columnas CUP (5) y DIS (6) de la misma tabla que ya se usa en /api/extraer-oferta.
// (La vieja ruta /api/verificar-cupos, que usaba sspmacr.forma_listado y a veces no
// respondía, se eliminó 2026-12-01: el frontend nunca la llamaba.)
app.post('/api/consultar-cupos', async (req, res) => {
    const { nrcs, ciclo, centro, carrera } = req.body;

    if (!nrcs || !Array.isArray(nrcs) || !ciclo || !centro || !carrera) {
        return res.status(400).json({ error: "Faltan datos (nrcs, ciclo, centro, carrera)" });
    }

    console.log(`\n[Cupos] Consultando ${nrcs.length} NRC(s) para ${carrera} en ${centro} (${ciclo})...`);

    const url = 'http://consulta.siiau.udg.mx/wco/sspseca.consulta_oferta';
    const formData = new URLSearchParams();
    formData.append('ciclop', ciclo);
    formData.append('cup', centro);
    formData.append('majrp', carrera);
    formData.append('crsep', '');
    formData.append('materiap', '');
    formData.append('horaip', '');
    formData.append('horafp', '');
    formData.append('edifp', '');
    formData.append('aulap', '');
    formData.append('ordenp', '0');
    formData.append('mostrarp', '2000'); // CUCEA (LIRH) pasa de 500 grupos: con 500 la oferta salía truncada

    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData.toString(),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });

        const buffer = await response.arrayBuffer();
        const decoder = new TextDecoder('iso-8859-1');
        const html = decoder.decode(buffer);

        const $ = cheerio.load(html);
        const cuposResult: { [nrc: string]: { cupos: number; disponibles: number } } = {};

        $('table[border="1"] > tbody > tr').each((i, row) => {
            const celdas = $(row).children('td');
            if (celdas.length >= 8) {
                const nrcFila = $(celdas[0]).text().trim();
                if (/^\d+$/.test(nrcFila) && nrcs.includes(nrcFila)) {
                    const cupos = parseInt($(celdas[5]).text().trim()) || 0;
                    const disponibles = parseInt($(celdas[6]).text().trim()) || 0;
                    cuposResult[nrcFila] = { cupos, disponibles };
                }
            }
        });

        console.log(`[Cupos] Se encontraron ${Object.keys(cuposResult).length} de ${nrcs.length} NRC(s) pedidos.`);
        res.json(cuposResult);
    } catch (error) {
        console.error("[Cupos] Error consultando SIIAU:", error);
        res.status(500).json({ error: "No se pudo conectar con el SIIAU" });
    }
});

// RASTREADOR DE RUTAS
console.log("Rutas cargadas en memoria: /api/status, /api/respaldo/:codigo (POST/GET), /api/catalogo/:carrera, /api/malla/:carrera, /api/extraer-oferta, /api/consultar-cupos");


// ENCENDEMOS EL MOTOR
// ENCENDEMOS EL MOTOR
app.listen(PUERTO, '0.0.0.0', () => {
    console.log(`Servidor Backend ejecutandose en: http://localhost:${PUERTO}`);
});