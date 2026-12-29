// Rutas que no exigen sesión. Todas las demás pasan antes por autorizar.
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rutas = require('express').Router();
const pool = require('../db');
const catalogos = require('../datos/catalogos');
const medicos = require('../datos/medicos');
const usuarios = require('../datos/usuarios');
const { manejar } = require('./manejar');
const { crearLimitador } = require('../seguridad/intentos');
const { ocultarCorreo } = require('../seguridad/auditoria');

// Estado del servicio y de su base de datos (medición de disponibilidad).
rutas.get('/salud', async(req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ estado: 'disponible' });
    } catch (error) {
        res.status(503).json({ estado: 'sin base de datos' });
    }
});

// Información institucional de la app móvil (RF_M01), sin datos personales.
rutas.get('/publico/especialidades', manejar(async(req, res) => {
    res.json(await catalogos.especialidadesPublicas());
}));
rutas.get('/publico/medicos', manejar(async(req, res) => {
    res.json(await medicos.publicos());
}));
rutas.get('/publico/medicos/:id/horarios', manejar(async(req, res) => {
    if (!/^[1-9]\d{0,8}$/.test(req.params.id)) {
        res.locals.errorPropio = true;
        return res.status(400).json({ error: 'El identificador no es válido.' });
    }
    res.json(await medicos.horarios(req.params.id));
}));

const limitador = crearLimitador({
    maximo: Number(process.env.LOGIN_MAX_INTENTOS) || 5,
    bloqueoMs: (Number(process.env.LOGIN_BLOQUEO_MINUTOS) || 15) * 60000
});
// Hash de relleno: el tiempo de respuesta no delata si un correo existe.
const HASH_RELLENO = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

rutas.post('/auth/login', async(req, res) => {
    const { correo, contrasena } = req.body || {};
    res.locals.errorPropio = true;
    if (typeof correo !== 'string' || typeof contrasena !== 'string' || !correo.trim() || !contrasena) {
        return res.status(400).json({ error: 'Ingrese su correo y contraseña.' });
    }
    const correoLimpio = correo.trim().toLowerCase();
    req.detalleAuditoria = ocultarCorreo(correoLimpio);
    const clave = `${req.ip}|${correoLimpio.slice(0, 150)}`;

    try {
        const espera = limitador.segundosBloqueado(clave);
        if (espera > 0) {
            res.set('Retry-After', String(espera));
            return res.status(429).json({
                error: `Demasiados intentos. Vuelva a intentar en ${Math.ceil(espera / 60)} minuto(s).`
            });
        }
        limitador.contar(clave);

        const usuario = await usuarios.porCorreo(correoLimpio);
        const claveValida = await bcrypt.compare(contrasena, usuario ? usuario.contrasena : HASH_RELLENO);

        // Misma respuesta para correo inexistente, clave errónea y usuario inactivo.
        if (!usuario || !claveValida || usuario.estado !== true) {
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }
        limitador.limpiar(clave);
        req.usuario = { id_usuario: usuario.id_usuario, rol: usuario.rol_usuario };

        const token = jwt.sign({ id_usuario: usuario.id_usuario, rol: usuario.rol_usuario },
            process.env.JWT_SECRET, { expiresIn: '2h', algorithm: 'HS256' });

        res.json({
            mensaje: 'Login exitoso',
            token,
            usuario: {
                id_usuario: usuario.id_usuario,
                correo_electronico: usuario.correo_electronico,
                rol_usuario: usuario.rol_usuario,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos
            }
        });
    } catch (error) {
        console.error('Error en el login:', error.code || error.name);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = rutas;
