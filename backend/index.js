// API única de Salud360. La usan la aplicación web y la móvil.
// Cada petición sigue este camino: seguridad -> rutas -> servicios -> datos -> PostgreSQL.
require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const { autorizar } = require('./seguridad/autorizacion');
const { auditar } = require('./seguridad/auditoria');
const { protegerErrores, errorFinal } = require('./seguridad/respuestas');
const { validarConfiguracion, origenesPermitidos, cabeceras } = require('./seguridad/configuracion');

const app = express();
app.disable('x-powered-by');
app.use(cabeceras);
app.use(auditar);
app.use(cors({ origin: origenesPermitidos() }));
app.use(express.json({ limit: '100kb' }));
app.use(protegerErrores);

app.use('/api', require('./rutas/acceso'));

// A partir de aquí, toda ruta exige sesión válida, rol y pertenencia.
app.use('/api', (req, res, next) => {
    res.locals.errorPropio = true;
    return autorizar(req, res, (error) => {
        res.locals.errorPropio = false;
        next(error);
    });
});
for (const modulo of ['pacientes', 'catalogos', 'medicos', 'citas', 'historiales', 'recepcionistas', 'panel', 'mfa', 'reportes', 'notificaciones']) {
    app.use('/api', require(`./rutas/${modulo}`));
}

app.use('/api', (req, res) => {
    res.locals.errorPropio = true;
    res.status(404).json({ error: 'Recurso no encontrado' });
});
app.use(errorFinal);

if (require.main === module) {
    validarConfiguracion();
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`API de Salud360 en el puerto ${PORT}`));
}

module.exports = app;
