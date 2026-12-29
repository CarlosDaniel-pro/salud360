function validarConfiguracion(env = process.env) {
    const faltan = ['DB_USER', 'DB_PASSWORD', 'DB_HOST', 'DB_NAME', 'JWT_SECRET'].filter((v) => !env[v]);
    if (faltan.length) throw new Error(`Faltan variables en .env: ${faltan.join(', ')}`);
    if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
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
module.exports = { validarConfiguracion, origenesPermitidos, cabeceras, claveSegura, exigirClaveSegura };
