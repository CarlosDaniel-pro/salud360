const rutas = require('express').Router();
const medicos = require('../datos/medicos');
const { diaConChoque } = require('../servicios/horarios');
const { exigirClaveSegura } = require('../seguridad/configuracion');
const { manejar, noEncontrado } = require('./manejar');

rutas.get('/medicos', manejar(async(req, res) => {
    const lista = await medicos.listar();
    // Cédula, teléfono y correo solo los necesita el administrador.
    if (req.usuario.rol !== 'Admin') {
        for (const medico of lista) {
            delete medico.cedula;
            delete medico.telefono;
            delete medico.correo_electronico;
            delete medico.id_usuario;
            delete medico.mfa;
        }
    }
    res.json(lista);
}));
rutas.post('/medicos', exigirClaveSegura, manejar(async(req, res) => {
    const id = await medicos.crear(req.body);
    res.status(201).json({ message: 'Médico registrado exitosamente', id_medico: id });
}));
rutas.get('/medicos/especialidad/:id', manejar(async(req, res) => {
    res.json(await medicos.porEspecialidad(req.params.id));
}));
rutas.put('/medicos/:id', manejar(async(req, res) => {
    if (!await medicos.actualizar(req.params.id, req.body)) throw noEncontrado('El médico no existe');
    res.json({ message: 'Datos del médico actualizados correctamente' });
}));
rutas.patch('/medicos/:id/desactivar', manejar(async(req, res) => {
    if (!await medicos.desactivar(req.params.id)) throw noEncontrado('El médico no existe');
    res.json({ message: 'Médico desactivado del sistema' });
}));
rutas.get('/medicos/:id/horarios', manejar(async(req, res) => {
    res.json(await medicos.horarios(req.params.id));
}));
rutas.post('/medicos/:id/horarios', manejar(async(req, res) => {
    const bloques = Array.isArray(req.body?.horarios) ? req.body.horarios : [];
    const dia = diaConChoque(bloques);
    if (dia !== null) {
        return res.status(400).json({
            error: `Conflicto de horario detectado en el día ${dia}. Los bloques no pueden superponerse.`
        });
    }
    await medicos.guardarHorarios(req.params.id, bloques);
    res.json({ message: 'Horarios actualizados correctamente' });
}));
rutas.get('/medico/perfil/:id_usuario', manejar(async(req, res) => {
    const perfil = await medicos.perfil(req.params.id_usuario);
    if (!perfil) throw noEncontrado('Médico no encontrado');
    res.json(perfil);
}));

module.exports = rutas;
