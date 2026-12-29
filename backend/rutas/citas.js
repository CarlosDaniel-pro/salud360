const rutas = require('express').Router();
const citas = require('../datos/citas');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/citas', manejar(async(req, res) => {
    res.json(await citas.listar());
}));
rutas.get('/citas/hoy', manejar(async(req, res) => {
    res.json(await citas.deHoy());
}));
rutas.get('/medico/citas', manejar(async(req, res) => {
    res.json(await citas.listar());
}));
// ?todas=true incluye también las citas finalizadas y canceladas
rutas.get('/medico/citas/:idUsuario', manejar(async(req, res) => {
    res.json(await citas.delMedico(req.params.idUsuario, req.query.todas === 'true'));
}));
rutas.post('/citas', manejar(async(req, res) => {
    const id = await citas.agendar(req.body);
    res.status(201).json({ message: 'Cita agendada exitosamente', id_cita: id });
}));
rutas.put('/citas/:id', manejar(async(req, res) => {
    const cita = await citas.reprogramar(req.params.id, req.body);
    if (!cita) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita actualizada exitosamente', cita });
}));
rutas.patch('/citas/:id/atender', manejar(async(req, res) => {
    if (!await citas.cambiarEstado(req.params.id, 'Finalizada')) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita marcada como finalizada' });
}));
rutas.patch('/citas/:id/cancelar', manejar(async(req, res) => {
    if (!await citas.cambiarEstado(req.params.id, 'Cancelada')) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita cancelada exitosamente' });
}));

module.exports = rutas;
