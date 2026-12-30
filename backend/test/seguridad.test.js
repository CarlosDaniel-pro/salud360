// Requiere una base de PRUEBAS cargada con todos los scripts de db/. Los datos cambian.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
if (!/prueba/i.test(process.env.DB_NAME || '')) {
    throw new Error('Por seguridad, DB_NAME debe contener la palabra "prueba".');
}
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas-automaticas-0001';
const app = require('../index');
const pool = require('../db');
const { politica } = require('../seguridad/permisos');
const { verificarMfa } = require('./apoyo');

const CLAVE = 'Pruebas-Salud360';
let servidor, base;
const t = {};
async function pedir(metodo, ruta, { token, cuerpo, crudo } = {}) {
    const r = await fetch(base + ruta, {
        method: metodo,
        headers: {
            ...(token ? { authorization: `Bearer ${token}` } : {}),
            ...(cuerpo || crudo ? { 'content-type': 'application/json' } : {})
        },
        body: crudo || (cuerpo ? JSON.stringify(cuerpo) : undefined)
    });
    const texto = await r.text();
    let datos;
    try { datos = JSON.parse(texto); } catch { datos = texto; }
    return { estado: r.status, datos, cabeceras: r.headers };
}
const entrar = (correo, contrasena = CLAVE) => pedir('POST', '/auth/login', { cuerpo: { correo, contrasena } });
const esperarAuditoria = () => new Promise((r) => setTimeout(r, 200));

test.before(async() => {
    servidor = app.listen(0);
    await new Promise((r) => servidor.once('listening', r));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
    for (const [n, c] of [['admin', 'admin'], ['m1', 'medico1'], ['m2', 'medico2'], ['rec', 'recepcion']]) {
        const r = await entrar(`${c}@prueba.local`);
        assert.equal(r.estado, 200);
        t[n] = await verificarMfa(base, r.datos.token);
    }
});
test.after(async() => { servidor.close(); await pool.end(); });

test('PS-01 las rutas privadas responden 401 sin token', async() => {
    for (const [metodo, ruta] of politica) {
        const r = await pedir(metodo, ruta.replace(/:\w+/g, '1'));
        assert.equal(r.estado, 401, `${metodo} ${ruta}`);
    }
});
test('PS-02 cada ruta rechaza con 403 a los roles no autorizados', async() => {
    const tokens = { Admin: t.admin, Medico: t.m1, Recepcionista: t.rec };
    let combinaciones = 0;
    for (const [metodo, ruta, roles] of politica) {
        for (const rol of Object.keys(tokens).filter((r) => !roles.includes(r))) {
            const r = await pedir(metodo, ruta.replace(/:\w+/g, '1'), { token: tokens[rol] });
            assert.equal(r.estado, 403, `${rol} ${metodo} ${ruta}`);
            combinaciones++;
        }
    }
    assert.ok(combinaciones > 50);
});
test('PS-03 cada rol puede consultar lo suyo', async() => {
    for (const [token, ruta] of [
        [t.admin, '/medicos'], [t.admin, '/recepcionistas'], [t.admin, '/dashboard/estadisticas'],
        [t.admin, '/dashboard/actividad-reciente'], [t.m1, '/historiales'], [t.m1, '/diagnosticos'],
        [t.m1, '/medico/citas/2'], [t.m1, '/medico/perfil/2'], [t.m1, '/pacientes'],
        [t.rec, '/citas'], [t.rec, '/citas/hoy'], [t.rec, '/pacientes'], [t.rec, '/pacientes/1'],
        [t.rec, '/pacientes/cedula/0100000006'], [t.rec, '/recepcionista/perfil/4'], [t.rec, '/medicos/1/horarios']
    ]) assert.equal((await pedir('GET', ruta, { token })).estado, 200, ruta);
});
test('PS-04 token alterado, vencido o sin firma se rechaza', async() => {
    const datos = { id_usuario: 1, rol: 'Admin' };
    const vencido = jwt.sign(datos, process.env.JWT_SECRET, { expiresIn: -10 });
    const ajeno = jwt.sign(datos, 'otra-clave-que-no-es-la-del-servidor');
    const sinFirma = jwt.sign(datos, '', { algorithm: 'none' });
    for (const token of [vencido, ajeno, sinFirma, `${t.admin}x`]) {
        assert.equal((await pedir('GET', '/recepcionistas', { token })).estado, 401);
    }
});
test('PS-05 el rol se toma de la base y no del token', async() => {
    const token = jwt.sign({ id_usuario: 4, rol: 'Admin' }, process.env.JWT_SECRET);
    assert.equal((await pedir('GET', '/recepcionistas', { token })).estado, 403);
});
test('PS-06 un usuario inactivo no puede entrar', async() => {
    const r = await entrar('inactivo@prueba.local');
    assert.equal(r.estado, 401);
    assert.equal(r.datos.error, 'Credenciales incorrectas');
});
// Se usa la recepcionista: un médico con citas pendientes ya no se puede dar de baja (RF_07).
test('PS-07 desactivar a un usuario corta su sesión abierta', async() => {
    await pool.query('UPDATE persona SET estado = false WHERE id_persona = 4');
    try {
        assert.equal((await pedir('GET', '/citas', { token: t.rec })).estado, 401);
    } finally {
        await pool.query('UPDATE persona SET estado = true WHERE id_persona = 4');
    }
});
test('PS-08 el sexto intento de login se bloquea, también en paralelo', async() => {
    for (let i = 0; i < 5; i++) assert.equal((await entrar('fuerza@prueba.local', 'mala')).estado, 401);
    const r = await entrar('fuerza@prueba.local', 'mala');
    assert.equal(r.estado, 429);
    assert.ok(Number(r.cabeceras.get('retry-after')) > 0);
    const lote = await Promise.all(Array.from({ length: 20 }, () => entrar('paralelo@prueba.local', 'mala')));
    assert.equal(lote.filter((x) => x.estado === 401).length, 5);
});
test('PS-09 un médico no accede a registros de otro', async() => {
    for (const [metodo, ruta, cuerpo] of [
        ['GET', '/medico/perfil/3'], ['GET', '/medico/citas/3'], ['PATCH', '/citas/3/atender'],
        ['PATCH', '/citas/3/cancelar'], ['DELETE', '/historial/2'], ['PUT', '/historial/2', { id_medico: 1 }],
        ['POST', '/historial', { id_paciente: 1, id_medico: 2 }], ['PUT', '/historial/1', { id_medico: 2 }]
    ]) assert.equal((await pedir(metodo, ruta, { token: t.m1, cuerpo })).estado, 403, `${metodo} ${ruta}`);
    const { rows } = await pool.query('SELECT count(*)::int n FROM historial_medico WHERE id_historial = 2');
    assert.equal(rows[0].n, 1);
});
test('PS-10 las operaciones legítimas siguen funcionando', async() => {
    const h = await pedir('POST', '/historial', { token: t.m1, cuerpo: {
        id_paciente: 1, id_medico: 1, id_especialidad: 1, estatura: 1.7, peso: 70, motivo: 'x', diagnosticos: [1] } });
    assert.equal(h.estado, 201);
    assert.equal(h.datos.imc_calculado, '24.22');
    assert.equal((await pedir('PATCH', '/citas/1/atender', { token: t.m1 })).estado, 200);
    assert.equal((await pedir('POST', '/especialidades', { token: t.admin, cuerpo: { nombre: 'Nueva', descripcion: 'y' } })).estado, 201);
});
test('PS-11 los errores no revelan SQL ni detalles internos', async() => {
    const r1 = await pedir('GET', '/pacientes/abc', { token: t.rec });
    assert.equal(r1.estado, 400);
    const r2 = await pedir('POST', '/pacientes', { token: t.rec, cuerpo: { cedula: '0100000006', nombres: 'a' } });
    const r3 = await pedir('POST', '/especialidades', { token: t.admin, cuerpo: { nombre: null } });
    const r4 = await pedir('POST', '/auth/login', { crudo: '{mal' });
    assert.equal(r4.estado, 400);
    for (const r of [r1, r2, r3, r4]) {
        assert.ok(r.estado >= 400);
        assert.doesNotMatch(JSON.stringify(r.datos), /violates|syntax|relation|column|null value|duplicate|constraint|node_modules/i);
    }
    const r5 = await pedir('POST', '/pacientes', { token: t.rec, cuerpo: { cedula: '123', nombres: 'a', apellidos: 'b', fecha_nacimiento: '1990-01-01', sexo: 'M' } });
    assert.match(r5.datos.error, /10 dígitos/);
});
test('PS-12 intentos de inyección no alteran la consulta', async() => {
    const r = await entrar("' OR '1'='1' --", "' OR '1'='1");
    assert.equal(r.estado, 401);
    assert.equal((await pedir('GET', `/pacientes/cedula/${encodeURIComponent("' OR 1=1--")}`, { token: t.rec })).estado, 400);
});
test('PS-13 se rechazan contraseñas débiles al crear usuarios', async() => {
    const r = await pedir('POST', '/recepcionistas', { token: t.admin, cuerpo: { contrasena: '1' } });
    assert.equal(r.estado, 400);
    assert.match(r.datos.error, /8 caracteres/);
});
test('PS-14 la recepción no recibe cédula ni teléfono de los médicos', async() => {
    const r = await pedir('GET', '/medicos', { token: t.rec });
    assert.ok(r.datos.length > 0);
    for (const m of r.datos) assert.ok(!('cedula' in m) && !('telefono' in m) && !('correo_electronico' in m));
});
test('PS-15 la auditoría registra eventos y no se puede alterar', async() => {
    await esperarAuditoria();
    const { rows } = await pool.query('SELECT DISTINCT evento FROM auditoria');
    const eventos = rows.map((r) => r.evento);
    for (const e of ['LOGIN_CORRECTO', 'LOGIN_FALLIDO', 'LOGIN_BLOQUEADO', 'ACCESO_SIN_SESION', 'ACCESO_DENEGADO', 'OPERACION_CRITICA', 'CONSULTA_SENSIBLE']) {
        assert.ok(eventos.includes(e), e);
    }
    for (const sql of ['UPDATE auditoria SET rol = NULL', 'DELETE FROM auditoria', 'TRUNCATE auditoria']) {
        await assert.rejects(pool.query(sql), /no se puede modificar/);
    }
    const texto = JSON.stringify((await pool.query('SELECT * FROM auditoria')).rows);
    assert.ok(!texto.includes(CLAVE) && !texto.includes('0100000006') && !texto.includes('medico1@'));
    assert.equal((await pedir('GET', '/auditoria?evento=LOGIN_FALLIDO', { token: t.admin })).estado, 200);
});
test('PS-16 la información pública no incluye datos personales', async() => {
    for (const ruta of ['/publico/especialidades', '/publico/medicos', '/publico/medicos/1/horarios']) {
        const r = await pedir('GET', ruta);
        assert.equal(r.estado, 200, ruta);
        assert.ok(r.datos.length > 0, ruta);
        assert.doesNotMatch(JSON.stringify(r.datos), /cedula|telefono|correo|licencia|estado|@/i);
    }
    assert.equal((await pedir('GET', '/publico/medicos/abc/horarios')).estado, 400);
    assert.equal((await pedir('GET', '/publico/pacientes')).estado, 401);
});
test('PS-17 el médico solo ve historiales de sus pacientes y el panel no los nombra', async() => {
    const pacientes = async(token) => new Set((await pedir('GET', '/historiales', { token })).datos.map((h) => h.id_paciente));
    // El paciente 2 tiene cita con el médico 1; el paciente 3 solo con el médico 2.
    await pool.query("INSERT INTO historial_medico (id_paciente,id_medico,estatura,peso,motivo) VALUES (3,2,1.2,25,'x')");
    const [m1, m2] = [await pacientes(t.m1), await pacientes(t.m2)];
    assert.ok(m1.has(2) && !m1.has(3));
    assert.ok(m2.has(3));
    const panel = await pedir('GET', '/dashboard/actividad-reciente', { token: t.admin });
    assert.doesNotMatch(JSON.stringify(panel.datos), /Pablo|Paula|Pedro/);
});
test('PR-01 el servidor sobrevive a un corte de conexiones de la base', async() => {
    await pool.query('SELECT 1');
    const { Client } = require('pg');
    const c = new Client({ user: process.env.DB_USER, password: process.env.DB_PASSWORD, host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME });
    await c.connect();
    await c.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()');
    await c.end();
    await new Promise((r) => setTimeout(r, 300));
    assert.equal((await pedir('GET', '/salud')).estado, 200);
});
