const jwt = require('jsonwebtoken');
const pool = require('../db');
const { buscarRegla } = require('./permisos');
const { vigenciaMs } = require('./mfa');
const mfaUsuario = require('../datos/mfa');

const esEntero = (v) => /^[1-9]\d{0,8}$/.test(String(v));
const negar = (res, estado, error) => res.status(estado).json({ error });

// Comprueba el token y consulta en la base si el usuario sigue activo y con qué rol.
// Así, desactivar a alguien corta su acceso aunque su token no haya vencido.
async function identificar(req) {
    const [tipo, token] = String(req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) return null;
    let datos;
    try {
        datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return null;
    }
    const { rows } = await pool.query(
        `SELECT u.id_usuario, u.rol_usuario AS rol, p.estado, m.id_medico
           FROM usuario u
           JOIN persona p ON p.id_persona = u.id_persona
           LEFT JOIN medico m ON m.id_usuario = u.id_usuario
          WHERE u.id_usuario = $1`, [datos.id_usuario]);
    if (!rows[0] || rows[0].estado !== true) return null;
    // Los tokens anteriores a la MFA no traen el dato «mfa»: siguen sirviendo para consultar.
    return { ...rows[0], vence: datos.exp, mfa: datos.mfa || 0 };
}

// Reglas de pertenencia: tener el rol no basta para tocar datos de otro usuario.
async function esPropio(req, regla) {
    const { parametros } = regla;
    const { usuario } = req;
    if (parametros.idPropio) return Number(parametros.idPropio) === usuario.id_usuario;

    if (parametros.idCitaPropia && usuario.rol === 'Medico') {
        const { rows } = await pool.query(
            'SELECT id_medico FROM cita_medica WHERE id_cita = $1', [parametros.idCitaPropia]);
        return rows.length > 0 && rows[0].id_medico === usuario.id_medico;
    }
    if (parametros.idHistorialPropio) {
        const { rows } = await pool.query(
            'SELECT id_medico FROM historial_medico WHERE id_historial = $1', [parametros.idHistorialPropio]);
        // Si no existe, el manejador de la ruta responde 404.
        if (rows.length > 0 && rows[0].id_medico !== usuario.id_medico) return false;
    }
    if (regla.ruta.startsWith('/historial') && ['POST', 'PUT'].includes(regla.metodo)) {
        return Number(req.body?.id_medico) === usuario.id_medico;
    }
    return true;
}

async function autorizar(req, res, next) {
    if (req.method === 'OPTIONS') return next();
    const usuario = await identificar(req);
    if (!usuario) return negar(res, 401, 'Sesión no válida o expirada. Inicie sesión nuevamente.');
    req.usuario = usuario;

    const regla = buscarRegla(req.method, req.path);
    if (!regla) return negar(res, 404, 'Recurso no encontrado');
    if (!regla.roles.includes(usuario.rol)) {
        return negar(res, 403, 'No tiene permiso para realizar esta operación.');
    }
    for (const [nombre, valor] of Object.entries(regla.parametros)) {
        const valido = nombre === 'cedula' ? /^\d{10}$/.test(valor) : esEntero(valor);
        if (!valido) return negar(res, 400, 'El identificador no es válido.');
    }
    if (!await esPropio(req, regla)) {
        return negar(res, 403, 'Solo puede acceder a sus propios registros.');
    }
    // El segundo factor va al final: quien no tiene permiso recibe el mismo rechazo de siempre.
    // Se responde 403 y no 401 para que los clientes no cierren la sesión.
    if (regla.mfa && Date.now() >= usuario.mfa * 1000 + vigenciaMs()) {
        const configurada = (await mfaUsuario.buscar(usuario.id_usuario))?.activo === true;
        req.faltaMfa = true;
        return res.status(403).json({
            error: 'Esta operación necesita la verificación en dos pasos.',
            codigo: configurada ? 'MFA_REQUERIDA' : 'MFA_SIN_CONFIGURAR'
        });
    }
    next();
}

module.exports = { autorizar };
