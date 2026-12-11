import mongoose from 'mongoose';

// Un registro por pareja (de, para): el código `de` compartió su horario
// con el código `para`, con el nombre/apodo que `de` escribió al enviar.
// Solo se guarda quién compartió, con quién y con qué nombre: el horario
// NO se guarda aquí, se lee aparte con GET /api/respaldo/:codigo cuando
// el compañero toca el compartido en el Comparador.
const compartidoSchema = new mongoose.Schema({
    de: {
        type: String,
        required: true,
        match: /^\d{9}$/
    },
    para: {
        type: String,
        required: true,
        match: /^\d{9}$/
    },
    nombre: {
        type: String,
        required: true,
        maxlength: 30
    },
    actualizadoEn: { type: Date, default: Date.now }
}, { minimize: false });

compartidoSchema.index({ de: 1, para: 1 }, { unique: true });

export const CompartidoModel = mongoose.model('Compartido', compartidoSchema);
