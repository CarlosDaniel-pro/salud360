const rutas = require('express').Router();
const historiales = require('../datos/historiales');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/historiales', manejar(async(req, res) => {
    res.json(await historiales.listarDelMedico(req.usuario.id_medico));
}));
rutas.post('/historial', manejar(async(req, res) => {
    const nuevo = await historiales.crear(req.body);
    res.status(201).json({
        message: 'Historial guardado exitosamente',
        id_historial: nuevo.id_historial,
        imc_calculado: nuevo.imc
    });
}));
rutas.put('/historial/:id', manejar(async(req, res) => {
    if (!await historiales.actualizar(req.params.id, req.body)) throw noEncontrado('Historial no encontrado');
    res.json({ message: 'Historial actualizado exitosamente', id_historial: req.params.id });
}));
rutas.delete('/historial/:id', manejar(async(req, res) => {
    if (!await historiales.darDeBaja(req.params.id)) throw noEncontrado('Historial no encontrado');
    res.json({ message: 'Historial dado de baja', id_historial: req.params.id });
}));

module.exports = rutas;
