function validarConfiguracion(env = process.env) {
    const base = env.DATABASE_URL ? [] : ['DB_USER', 'DB_PASSWORD', 'DB_HOST', 'DB_NAME'];
    const faltan = [...base, 'JWT_SECRET'].filter((v) => !env[v]);
    if (faltan.length) throw new Error(`Faltan variables en .env: ${faltan.join(', ')}`);
    if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
}
// En un servidor publicado, la dirección de la base suele venir completa en DATABASE_URL.
function conexion(env = process.env) {
    const ssl = env.DB_SSL === 'true' ? { rejectUnauthorized: env.DB_SSL_VERIFICAR !== 'false' } : false;
    if (env.DATABASE_URL) return { connectionString: env.DATABASE_URL, ssl };
    return {
        user: env.DB_USER, host: env.DB_HOST, database: env.DB_NAME,
        password: env.DB_PASSWORD, port: env.DB_PORT, ssl
    };
}
const origenesPermitidos = (env = process.env) =>
    (env.CORS_ORIGENES || 'http://localhost:4200,http://localhost:8100,http://localhost').split(',').map((o) => o.trim()).filter(Boolean);

function cabeceras(req, res, next) {
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store'
    });
    next();
}

// bcrypt solo usa los primeros 72 bytes.
function claveSegura(clave) {
    return typeof clave === 'string' && clave.length >= 8 && Buffer.byteLength(clave) <= 72 &&
        /\p{L}/u.test(clave) && /\d/.test(clave);
}
function exigirClaveSegura(req, res, next) {
    if (claveSegura(req.body?.contrasena)) return next();
    res.locals.errorPropio = true;
    res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres, con letras y números.' });
}
module.exports = { validarConfiguracion, conexion, origenesPermitidos, cabeceras, claveSegura, exigirClaveSegura };
