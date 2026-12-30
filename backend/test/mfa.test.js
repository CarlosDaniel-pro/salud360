// RFC-01: segundo factor en las operaciones críticas. Requiere una base de PRUEBAS.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
if (!/prueba/i.test(process.env.DB_NAME || '')) {
    throw new Error('Por seguridad, DB_NAME debe contener la palabra "prueba".');
}
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas-automaticas-0001';
const app = require('../index');
const pool = require('../db');
const mfa = require('../seguridad/mfa');
const { politica, buscarRegla } = require('../seguridad/permisos');
const { CLAVE, enviar, verificarMfa } = require('./apoyo');

let servidor, base;
const t = {};
async function pedir(metodo, ruta, token, cuerpo) {
    const r = await fetch(base + ruta, { method: metodo, body: cuerpo && JSON.stringify(cuerpo),
        headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) } });
    return { estado: r.status, datos: await r.json() };
}
const entrar = async(c) => (await pedir('POST', '/auth/login', null, { correo: `${c}@prueba.local`, contrasena: CLAVE })).datos.token;
const activar = (token, contrasena = CLAVE) => enviar(base, '/mfa/activar', token, { contrasena });
const verificar = (token, codigo) => enviar(base, '/mfa/verificar', token, { codigo });
const codigoDe = (secreto, desfase = 0) => mfa.codigo(secreto, mfa.pasoActual() + desfase);

test.before(async() => {
    servidor = app.listen(0);
    await new Promise((r) => servidor.once('listening', r));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
    await pool.query('DELETE FROM mfa_usuario');
    for (const [n, c] of [['admin', 'admin'], ['m1', 'medico1'], ['m2', 'medico2'], ['rec', 'recepcion']]) t[n] = await entrar(c);
});
test.after(async() => { servidor.close(); await pool.end(); });

test('MFA-01 el código coincide con los valores de referencia del RFC 6238', () => {
    const secreto = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // «12345678901234567890»
    for (const [segundos, esperado] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [20000000000, '353130']]) {
        assert.equal(mfa.codigo(secreto, mfa.pasoActual(segundos * 1000)), esperado);
    }
    assert.notEqual(mfa.pasoDelCodigo(secreto, '287082', 59000 + 30000), null);
    assert.equal(mfa.pasoDelCodigo(secreto, '287082', 59000 + 90000), null);
    for (const malo of [287082, '28708', 'abcdef', undefined]) assert.equal(mfa.pasoDelCodigo(secreto, malo, 59000), null);
});
test('MFA-02 toda operación que cambia datos exige el segundo factor', async() => {
    const exentas = ['PATCH /notificaciones/leidas', 'POST /mfa/activar', 'POST /mfa/verificar'];
    const tokens = { Admin: t.admin, Medico: t.m1, Recepcionista: t.rec };
    let probadas = 0;
    for (const [metodo, ruta, roles] of politica) {
        const regla = buscarRegla(metodo, ruta.replace(/:\w+/g, '1'));
        assert.equal(regla.mfa, metodo !== 'GET' && !exentas.includes(`${metodo} ${ruta}`), `${metodo} ${ruta}`);
        if (!regla.mfa) continue;
        const r = await pedir(metodo, ruta.replace(/:\w+/g, '1'), tokens[roles[0]], { id_medico: 1 });
        assert.deepEqual([r.estado, r.datos.codigo], [403, 'MFA_SIN_CONFIGURAR'], `${metodo} ${ruta}`);
        probadas++;
    }
    assert.ok(probadas >= 20);
});
test('MFA-03 una sesión anterior al cambio sigue consultando y puede verificarse sin volver a entrar', async() => {
    // Mismo contenido que los tokens de la versión anterior: no incluye «mfa».
    const anterior = jwt.sign({ id_usuario: 4, rol: 'Recepcionista' }, process.env.JWT_SECRET, { expiresIn: '2h' });
    for (const ruta of ['/citas', '/pacientes', '/medicos']) assert.equal((await pedir('GET', ruta, anterior)).estado, 200);
    assert.equal((await pedir('PATCH', '/citas/999/cancelar', anterior)).estado, 403);
    const nuevo = await verificarMfa(base, anterior);
    assert.equal((await pedir('PATCH', '/citas/999/cancelar', nuevo)).estado, 404);
    assert.equal(jwt.decode(nuevo).exp, jwt.decode(anterior).exp);
    assert.equal((await pedir('GET', '/citas', anterior)).estado, 200);
});
test('MFA-04 no se activa sin la contraseña y el secreto se guarda cifrado', async() => {
    const mala = await activar(t.m1, 'otra-clave-1');
    assert.deepEqual([mala.estado, mala.datos.error], [400, 'La contraseña no es correcta.']);
    const { estado, datos } = await activar(t.m1);
    assert.equal(estado, 200);
    assert.match(datos.enlace, /^otpauth:\/\/totp\/Salud360/);
    assert.match(datos.qr, /^data:image\//);
    const { rows: [fila] } = await pool.query('SELECT secreto, activo FROM mfa_usuario WHERE id_usuario = 2');
    assert.ok(!fila.secreto.includes(datos.secreto));
    assert.equal(fila.activo, false);
    assert.equal((await verificar(t.m1, codigoDe(datos.secreto))).estado, 200);
    // Ya activa: no se puede reemplazar el teléfono desde una sesión abierta.
    assert.equal((await activar(t.m1)).estado, 409);
});
test('MFA-05 un código sirve una sola vez, también en paralelo', async() => {
    const { datos: { secreto } } = await activar(t.m2);
    const codigo = codigoDe(secreto);
    const estados = (await Promise.all([1, 2, 3].map(() => verificar(t.m2, codigo)))).map((r) => r.estado);
    assert.deepEqual(estados.sort(), [200, 400, 400]);
});
test('MFA-06 la verificación vence y no sirve a otro usuario', async() => {
    const firmar = (id, rol, hace) => jwt.sign({ id_usuario: id, rol, mfa: Math.floor(Date.now() / 1000) - hace * 60 },
        process.env.JWT_SECRET, { expiresIn: '2h' });
    assert.equal((await pedir('PATCH', '/citas/999/cancelar', firmar(4, 'Recepcionista', 29))).estado, 404);
    const vencida = await pedir('PATCH', '/citas/999/cancelar', firmar(4, 'Recepcionista', 31));
    assert.deepEqual([vencida.estado, vencida.datos.codigo], [403, 'MFA_REQUERIDA']);
    // El segundo factor no reemplaza los permisos por rol ni la pertenencia.
    const medico = await pedir('PATCH', '/citas/3/cancelar', firmar(2, 'Medico', 0));
    assert.deepEqual([medico.estado, medico.datos.codigo], [403, undefined]);
});
test('MFA-07 el administrador restablece la MFA de quien perdió el teléfono', async() => {
    assert.equal((await pedir('DELETE', '/usuarios/2/mfa', t.admin)).datos.codigo, 'MFA_SIN_CONFIGURAR');
    const admin = await verificarMfa(base, t.admin);
    assert.equal((await pedir('DELETE', '/usuarios/2/mfa', t.rec)).estado, 403);
    assert.equal((await pedir('DELETE', '/usuarios/2/mfa', admin)).estado, 200);
    assert.equal((await pedir('DELETE', '/usuarios/2/mfa', admin)).estado, 404);
    assert.equal((await activar(t.m1)).estado, 200);
});
test('MFA-08 cinco códigos errados bloquean al usuario y queda en la auditoría', async() => {
    await activar(t.m2);
    for (let i = 0; i < 5; i++) await verificar(t.m2, 'x');
    assert.equal((await verificar(t.m2, '000000')).estado, 429);
    await new Promise((r) => setTimeout(r, 200));
    const { rows } = await pool.query("SELECT DISTINCT evento FROM auditoria WHERE evento LIKE 'MFA%' ORDER BY 1");
    assert.deepEqual(rows.map((r) => r.evento), ['MFA_CORRECTA', 'MFA_FALLIDA', 'MFA_REQUERIDA']);
});
