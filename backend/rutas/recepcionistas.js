const rutas = require('express').Router();
const recepcionistas = require('../datos/recepcionistas');
const { exigirClaveSegura } = require('../seguridad/configuracion');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/recepcionistas', manejar(async(req, res) => {
    res.json(await recepcionistas.listar());
}));
rutas.post('/recepcionistas', exigirClaveSegura, manejar(async(req, res) => {
    const id = await recepcionistas.crear(req.body);
    res.status(201).json({ message: 'Recepcionista registrada exitosamente', id_recepcionista: id });
}));
rutas.put('/recepcionistas/:id', manejar(async(req, res) => {
    if (!await recepcionistas.actualizar(req.params.id, req.body)) throw noEncontrado('La recepcionista no existe');
    res.json({ message: 'Datos actualizados correctamente' });
}));
rutas.patch('/recepcionistas/:id/desactivar', manejar(async(req, res) => {
    if (!await recepcionistas.desactivar(req.params.id)) throw noEncontrado('La recepcionista no existe');
    res.json({ message: 'Recepcionista desactivada del sistema' });
}));
rutas.get('/recepcionista/perfil/:idUsuario', manejar(async(req, res) => {
    const perfil = await recepcionistas.perfil(req.params.idUsuario);
    if (!perfil) throw noEncontrado('Recepcionista no encontrado');
    res.json(perfil);
}));

module.exports = rutas;
