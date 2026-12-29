const rutas = require('express').Router();
const panel = require('../datos/panel');
const { listarAuditoria } = require('../seguridad/auditoria');
const { manejar } = require('./manejar');

rutas.get('/dashboard/estadisticas', manejar(async(req, res) => {
    res.json(await panel.estadisticas());
}));
rutas.get('/dashboard/actividad-reciente', manejar(async(req, res) => {
    const filas = await panel.actividad();
    if (filas.length === 0) {
        return res.json([{ descripcion: 'Sistema operativo y conectado a la base de datos', tiempo: 'En línea' }]);
    }
    res.json(filas.map(({ descripcion, creado_en }) => {
        const f = new Date(creado_en);
        return {
            descripcion,
            tiempo: `${f.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })} - ${f.toLocaleDateString('es-EC')}`
        };
    }));
}));
rutas.get('/auditoria', manejar(listarAuditoria));

module.exports = rutas;
