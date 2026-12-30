const pool = require('../db');

const SENSIBLES = /^\/api\/(pacientes|historiales?|auditoria)(\/|$)/i;

function ocultarCorreo(correo) {
    const [nombre, dominio] = String(correo || '').split('@');
    return dominio ? `${nombre.slice(0, 2)}***@${dominio}`.slice(0, 150) : 'correo no válido';
}

function clasificar(req, estado) {
    const ruta = req.originalUrl.split('?')[0];
    if (/^\/api\/auth\/login\/?$/i.test(ruta)) {
        if (estado === 200) return 'LOGIN_CORRECTO';
        if (estado === 429) return 'LOGIN_BLOQUEADO';
        return 'LOGIN_FALLIDO';
    }
    if (estado === 401) return 'ACCESO_SIN_SESION';
    if (req.faltaMfa) return 'MFA_REQUERIDA';
    if (/^\/api\/mfa\//i.test(ruta) && estado !== 403) return estado < 400 ? 'MFA_CORRECTA' : 'MFA_FALLIDA';
    if (/^\/api\/notificaciones(\/|$)/i.test(ruta) && estado < 400) return null;
    if (estado === 403) return 'ACCESO_DENEGADO';
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        return estado < 400 ? 'OPERACION_CRITICA' : 'OPERACION_FALLIDA';
    }
    return SENSIBLES.test(ruta) ? 'CONSULTA_SENSIBLE' : null;
}

function auditar(req, res, next) {
    res.on('finish', () => {
        const evento = clasificar(req, res.statusCode);
        if (!evento) return;
        const ruta = req.originalUrl.split('?')[0]
            .replace(/(\/cedula\/).*/i, '$1***').slice(0, 300);
        const usuario = req.usuario || {};
        pool.query(
            `INSERT INTO auditoria (evento, id_usuario, rol, metodo, ruta, estado_http, ip, detalle)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [evento, usuario.id_usuario || null, usuario.rol || null, req.method, ruta,
                res.statusCode, String(req.ip || '').slice(0, 64), req.detalleAuditoria || null]
        ).catch((e) => console.error('AUDITORIA_NO_REGISTRADA', evento, e.code || e.name));
    });
    next();
}

async function listarAuditoria(req, res) {
    const evento = typeof req.query.evento === 'string' ? req.query.evento : null;
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 50, 1), 200);
    const { rows } = await pool.query(
        `SELECT * FROM auditoria WHERE ($1::text IS NULL OR evento = $1)
          ORDER BY id_auditoria DESC LIMIT $2`, [evento, limite]);
    res.json(rows);
}
module.exports = { auditar, listarAuditoria, ocultarCorreo };
