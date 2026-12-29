const rutas = require('express').Router();
const catalogos = require('../datos/catalogos');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/especialidades', manejar(async(req, res) => {
    res.json(await catalogos.especialidades());
}));
rutas.post('/especialidades', manejar(async(req, res) => {
    const especialidad = await catalogos.crearEspecialidad(req.body);
    res.status(201).json({ message: 'Especialidad creada exitosamente', especialidad });
}));
rutas.put('/especialidades/:id', manejar(async(req, res) => {
    const especialidad = await catalogos.actualizarEspecialidad(req.params.id, req.body);
    if (!especialidad) throw noEncontrado('La especialidad no existe');
    res.json({ message: 'Especialidad actualizada correctamente', especialidad });
}));
rutas.patch('/especialidades/:id/desactivar', manejar(async(req, res) => {
    if (!await catalogos.desactivarEspecialidad(req.params.id)) throw noEncontrado('La especialidad no existe');
    res.json({ message: 'Especialidad desactivada del sistema' });
}));
rutas.get('/diagnosticos', manejar(async(req, res) => {
    res.json(await catalogos.diagnosticos());
}));

module.exports = rutas;
