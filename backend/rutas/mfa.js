// Segundo factor para las operaciones críticas (RFC-01).
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const qrcode = require('qrcode-generator');
const rutas = require('express').Router();
const datos = require('../datos/mfa');
const usuarios = require('../datos/usuarios');
const mfa = require('../seguridad/mfa');
const { crearLimitador } = require('../seguridad/intentos');
const { manejar, noEncontrado } = require('./manejar');

// Un solo límite por usuario para la contraseña y el código.
const limitador = crearLimitador({
    maximo: Number(process.env.LOGIN_MAX_INTENTOS) || 5,
    bloqueoMs: (Number(process.env.LOGIN_BLOQUEO_MINUTOS) || 15) * 60000
});
function responder(res, estado, error, codigo) {
    res.locals.errorPropio = true;
    res.status(estado).json({ error, ...(codigo && { codigo }) });
}
function bloqueado(req, res) {
    const espera = limitador.segundosBloqueado(req.usuario.id_usuario);
    if (espera === 0) return false;
    res.set('Retry-After', String(espera));
    responder(res, 429, `Demasiados intentos. Vuelva a intentar en ${Math.ceil(espera / 60)} minuto(s).`);
    return true;
}

// Primera vez. Pide la contraseña: con una sesión robada no se puede registrar otro teléfono.
rutas.post('/mfa/activar', manejar(async(req, res) => {
    const { id_usuario: id } = req.usuario;
    if (bloqueado(req, res)) return;
    limitador.contar(id);
    const usuario = await usuarios.porId(id);
    const contrasena = req.body?.contrasena;
    if (typeof contrasena !== 'string' || !await bcrypt.compare(contrasena, usuario.contrasena)) {
        return responder(res, 400, 'La contraseña no es correcta.');
    }
    limitador.limpiar(id);
    const secreto = mfa.nuevoSecreto();
    if (!await datos.proponer(id, mfa.cifrar(secreto))) {
        return responder(res, 409, 'La verificación en dos pasos ya está activa.', 'MFA_REQUERIDA');
    }
    const enlace = mfa.enlace(secreto, usuario.correo_electronico);
    const qr = qrcode(0, 'M');
    qr.addData(enlace);
    qr.make();
    res.json({ secreto, enlace, qr: qr.createDataURL(5, 20) });
}));

// Cambia el token por otro que permite operaciones críticas durante unos minutos.
// Conserva el vencimiento de la sesión: verificar un código no la alarga.
rutas.post('/mfa/verificar', manejar(async(req, res) => {
    const { id_usuario: id, rol, vence } = req.usuario;
    if (bloqueado(req, res)) return;
    limitador.contar(id);
    const registro = await datos.buscar(id);
    if (!registro) return responder(res, 409, 'Primero configure la verificación en dos pasos.', 'MFA_SIN_CONFIGURAR');
    const paso = mfa.pasoDelCodigo(mfa.descifrar(registro.secreto), req.body?.codigo);
    if (paso === null || !await datos.consumir(id, registro.secreto, paso)) {
        return responder(res, 400, 'El código no es correcto o ya se usó. Espere el siguiente.');
    }
    limitador.limpiar(id);
    const ahora = Math.floor(Date.now() / 1000);
    const token = jwt.sign({ id_usuario: id, rol, mfa: ahora, exp: vence }, process.env.JWT_SECRET, { algorithm: 'HS256' });
    res.json({ token, valido_hasta: new Date(Math.min(ahora * 1000 + mfa.vigenciaMs(), vence * 1000)) });
}));

// Pérdida del teléfono: el administrador borra el registro y el usuario lo configura otra vez.
rutas.delete('/usuarios/:id/mfa', manejar(async(req, res) => {
    if (!await datos.restablecer(req.params.id)) throw noEncontrado('El usuario no tiene verificación en dos pasos');
    res.json({ message: 'Verificación en dos pasos restablecida' });
}));

module.exports = rutas;
