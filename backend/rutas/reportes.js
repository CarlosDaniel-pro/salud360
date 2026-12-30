const rutas = require('express').Router();
const reportes = require('../datos/reportes');
const { manejar } = require('./manejar');

const esFecha = (f) => {
    if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
};

// ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD, hasta un año.
rutas.get('/reportes/indicadores', manejar(async(req, res) => {
    const { desde, hasta } = req.query;
    const dias = esFecha(desde) && esFecha(hasta) ? (Date.parse(hasta) - Date.parse(desde)) / 86400000 : -1;
    if (dias < 0 || dias > 366) {
        res.locals.errorPropio = true;
        return res.status(400).json({ error: 'Indique un período válido de hasta un año.' });
    }
    res.json(await reportes.indicadores(desde, hasta));
}));

module.exports = rutas;
