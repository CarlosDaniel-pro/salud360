// Avisos de citas para el médico y la recepción. Cada usuario ve solo los suyos.
const rutas = require('express').Router();
const notificaciones = require('../datos/notificaciones');
const { manejar } = require('./manejar');

rutas.get('/notificaciones', manejar(async(req, res) => {
    const { id_usuario: id, id_medico: idMedico } = req.usuario;
    const [resumen, lista] = await Promise.all([notificaciones.resumen(id, idMedico), notificaciones.listar(id)]);
    res.json({ ...resumen, notificaciones: lista });
}));
rutas.patch('/notificaciones/leidas', manejar(async(req, res) => {
    const hasta = Number(req.body?.hasta);
    if (!Number.isSafeInteger(hasta) || hasta < 1) {
        res.locals.errorPropio = true;
        return res.status(400).json({ error: 'Indique hasta qué aviso se leyó.' });
    }
    res.json({ leidas: await notificaciones.marcarLeidas(req.usuario.id_usuario, hasta) });
}));

module.exports = rutas;
