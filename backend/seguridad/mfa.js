// Segundo factor por código temporal (TOTP, RFC 6238). Lo genera una aplicación como
// Google Authenticator, sin correo, SMS ni otro servicio externo que pueda fallar.
const crypto = require('crypto');

const PERIODO = 30;
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// Minutos durante los que un código verificado permite operaciones críticas.
const vigenciaMs = (env = process.env) => (Number(env.MFA_VIGENCIA_MINUTOS) || 30) * 60000;

const nuevoSecreto = () => Array.from(crypto.randomBytes(32), (b) => BASE32[b % 32]).join('');

function decodificar(secreto) {
    let bits = '';
    for (const letra of secreto) bits += BASE32.indexOf(letra).toString(2).padStart(5, '0');
    return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
}

const pasoActual = (ahora = Date.now()) => Math.floor(ahora / 1000 / PERIODO);

function codigo(secreto, paso) {
    const contador = Buffer.alloc(8);
    contador.writeBigUInt64BE(BigInt(paso));
    const h = crypto.createHmac('sha1', decodificar(secreto)).update(contador).digest();
    const inicio = h[h.length - 1] & 15;
    return String((h.readUInt32BE(inicio) & 0x7fffffff) % 1e6).padStart(6, '0');
}

// Devuelve el paso al que corresponde el código, o null. Acepta un paso de diferencia
// por si el reloj del teléfono está adelantado o atrasado hasta 30 segundos.
function pasoDelCodigo(secreto, recibido, ahora = Date.now()) {
    if (typeof recibido !== 'string' || !/^\d{6}$/.test(recibido)) return null;
    const actual = pasoActual(ahora);
    for (const paso of [actual, actual - 1, actual + 1]) {
        if (crypto.timingSafeEqual(Buffer.from(codigo(secreto, paso)), Buffer.from(recibido))) return paso;
    }
    return null;
}

const enlace = (secreto, correo) =>
    `otpauth://totp/${encodeURIComponent(`Salud360:${correo}`)}?secret=${secreto}&issuer=Salud360&digits=6&period=${PERIODO}`;

// El secreto se guarda cifrado: una copia de la base no basta para generar códigos.
// Si no se define MFA_CLAVE se usa JWT_SECRET, para no impedir el arranque de un servidor existente.
const clave = (env = process.env) =>
    Buffer.from(crypto.hkdfSync('sha256', env.MFA_CLAVE || env.JWT_SECRET, '', 'salud360-mfa', 32));

function cifrar(texto, env) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', clave(env), iv);
    const datos = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
    return [iv, c.getAuthTag(), datos].map((b) => b.toString('base64')).join('.');
}
function descifrar(guardado, env) {
    const [iv, marca, datos] = guardado.split('.').map((p) => Buffer.from(p, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', clave(env), iv, { authTagLength: 16 });
    d.setAuthTag(marca);
    return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
}

module.exports = { vigenciaMs, nuevoSecreto, pasoActual, codigo, pasoDelCodigo, enlace, cifrar, descifrar };
