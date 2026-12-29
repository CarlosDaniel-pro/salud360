const rutas = require('express').Router();
const pacientes = require('../datos/pacientes');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/pacientes', manejar(async(req, res) => {
    res.json(await pacientes.listar());
}));
rutas.post('/pacientes', manejar(async(req, res) => {
    const id = await pacientes.crear(req.body);
    res.status(201).json({ message: 'Paciente registrado exitosamente', id_paciente: id });
}));
rutas.get('/pacientes/cedula/:cedula', manejar(async(req, res) => {
    const paciente = await pacientes.porCedula(req.params.cedula);
    if (!paciente) throw noEncontrado('Paciente no encontrado');
    res.json(paciente);
}));
rutas.get('/pacientes/:id', manejar(async(req, res) => {
    const paciente = await pacientes.porId(req.params.id);
    if (!paciente) throw noEncontrado('Paciente no encontrado');
    res.json(paciente);
}));
rutas.put('/pacientes/:id', manejar(async(req, res) => {
    if (!await pacientes.actualizar(req.params.id, req.body)) throw noEncontrado('Paciente no encontrado');
    res.json({ message: 'Paciente actualizado exitosamente' });
}));
rutas.patch('/pacientes/:id/desactivar', manejar(async(req, res) => {
    if (!await pacientes.desactivar(req.params.id)) throw noEncontrado('Paciente no encontrado');
    res.json({ message: 'Paciente desactivado del sistema' });
}));

module.exports = rutas;
