const rutas = require('express').Router();
const citas = require('../datos/citas');
const { cuposLibres, diaDeLaSemana } = require('../servicios/horarios');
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
// Horas libres de un médico en una fecha. ?sin=ID ignora la cita que se va a reprogramar.
rutas.get('/medicos/:id/cupos', manejar(async(req, res) => {
    const fecha = String(req.query.fecha || '');
    const valida = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(fecha));
    if (!valida) {
        res.locals.errorPropio = true;
        return res.status(400).json({ error: 'Indique la fecha con el formato AAAA-MM-DD.' });
    }
    const agenda = await citas.agendaDelDia(req.params.id, fecha, diaDeLaSemana(fecha));
    if (fecha < agenda.hoy) return res.json([]);
    const ocupadas = agenda.ocupadas.filter((c) => c.id_cita !== Number(req.query.sin));
    res.json(cuposLibres(agenda.bloques, ocupadas, { desde: fecha === agenda.hoy ? agenda.hora : '00:00' }));
}));
rutas.post('/citas', manejar(async(req, res) => {
    const id = await citas.agendar(req.body, req.usuario.id_usuario);
    res.status(201).json({ message: 'Cita agendada exitosamente', id_cita: id });
}));
rutas.put('/citas/:id', manejar(async(req, res) => {
    const cita = await citas.reprogramar(req.params.id, req.body, req.usuario.id_usuario);
    if (!cita) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita actualizada exitosamente', cita });
}));
rutas.patch('/citas/:id/atender', manejar(async(req, res) => {
    if (!await citas.cambiarEstado(req.params.id, 'Finalizada')) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita marcada como finalizada' });
}));
rutas.patch('/citas/:id/cancelar', manejar(async(req, res) => {
    if (!await citas.cambiarEstado(req.params.id, 'Cancelada', req.usuario.id_usuario)) throw noEncontrado('Cita médica no encontrada');
    res.json({ message: 'Cita cancelada exitosamente' });
}));

module.exports = rutas;
