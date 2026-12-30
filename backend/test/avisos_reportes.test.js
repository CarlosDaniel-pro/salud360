// Notificaciones de citas y reporte de indicadores. Requiere una base de PRUEBAS.
const test = require('node:test');
const assert = require('node:assert/strict');
if (!/prueba/i.test(process.env.DB_NAME || '')) {
    throw new Error('Por seguridad, DB_NAME debe contener la palabra "prueba".');
}
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas-automaticas-0001';
const app = require('../index');
const pool = require('../db');
const { CLAVE, verificarMfa } = require('./apoyo');

let servidor, base;
const t = {};
async function pedir(metodo, ruta, token, cuerpo) {
    const r = await fetch(base + ruta, { method: metodo, body: cuerpo && JSON.stringify(cuerpo),
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` } });
    return { estado: r.status, datos: await r.json() };
}
const avisos = async(quien) => (await pedir('GET', '/notificaciones', t[quien])).datos;
// Un lunes lejano, para no chocar con las citas de las otras pruebas.
const lunes = (semanas) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7) + semanas * 7);
    return d.toISOString().slice(0, 10);
};
const agendar = (quien, semanas) => pedir('POST', '/citas', t[quien], { id_paciente: 1, id_medico: 1, id_especialidad: 1,
    fecha: lunes(semanas), hora_inicio: '08:00', hora_fin: '08:30' });

test.before(async() => {
    servidor = app.listen(0);
    await new Promise((r) => servidor.once('listening', r));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
    for (const [n, c] of [['admin', 'admin'], ['m1', 'medico1'], ['m2', 'medico2'], ['rec', 'recepcion']]) {
        const { datos } = await pedir('POST', '/auth/login', '', { correo: `${c}@prueba.local`, contrasena: CLAVE });
        t[n] = await verificarMfa(base, datos.token);
    }
});
test.after(async() => { servidor.close(); await pool.end(); });

test('NC-01 el médico recibe un aviso cuando recepción agenda, reprograma o cancela', async() => {
    const { datos: { id_cita: id } } = await agendar('rec', 30);
    await pedir('PUT', `/citas/${id}`, t.rec, { fecha: lunes(30), hora_inicio: '09:00', hora_fin: '09:30' });
    await pedir('PATCH', `/citas/${id}/cancelar`, t.rec);
    const { no_leidas: n, notificaciones } = await avisos('m1');
    assert.equal(n, 3);
    assert.deepEqual(notificaciones.map((a) => [a.tipo, a.hora]), [['Cancelada', '09:00'], ['Reprogramada', '09:00'], ['Agendada', '08:00']]);
    // Ni quien hizo el cambio ni otro médico reciben el aviso.
    assert.equal((await avisos('rec')).no_leidas, 0);
    assert.equal((await avisos('m2')).notificaciones.length, 0);
});
test('NC-02 si el médico cancela, el aviso llega a recepción', async() => {
    const { datos: { id_cita: id } } = await agendar('m1', 31);
    assert.equal((await pedir('PATCH', `/citas/${id}/cancelar`, t.m1)).estado, 200);
    const { notificaciones: [aviso] } = await avisos('rec');
    assert.deepEqual([aviso.id_cita, aviso.tipo], [id, 'Cancelada']);
    // La cuenta de recepción dada de baja no recibe avisos.
    assert.equal((await pool.query('SELECT count(*)::int n FROM notificacion WHERE id_usuario = 5')).rows[0].n, 0);
});
test('NC-03 una cita rechazada no genera avisos y leerlos afecta solo a los propios', async() => {
    const antes = await avisos('m1');
    assert.equal((await pedir('POST', '/citas', t.rec, { id_paciente: 1, id_medico: 1, id_especialidad: 1,
        fecha: lunes(-3), hora_inicio: '08:00', hora_fin: '08:30' })).estado, 400);
    assert.equal((await avisos('m1')).no_leidas, antes.no_leidas);
    // Un aviso que llega después de abrir la lista sigue sin leer.
    await agendar('rec', 32);
    assert.equal((await pedir('PATCH', '/notificaciones/leidas', t.m1, { hasta: antes.notificaciones[0].id })).estado, 200);
    assert.equal((await avisos('m1')).no_leidas, 1);
    assert.equal((await avisos('rec')).no_leidas, 1);
    assert.equal((await pedir('PATCH', '/notificaciones/leidas', t.m1, {})).estado, 400);
});
test('NC-04 el recordatorio cuenta las citas de hoy y de mañana según el rol', async() => {
    const contar = async(dias, medico) => (await pool.query(`SELECT count(*)::int AS n FROM cita_medica
        WHERE estado = 'Agendada' AND fecha = CURRENT_DATE + $1::int AND ($2::int IS NULL OR id_medico = $2)`, [dias, medico])).rows[0].n;
    for (const [quien, medico] of [['rec', null], ['m1', 1], ['m2', 2]]) {
        const { citas_hoy: hoy, citas_manana: manana } = await avisos(quien);
        assert.deepEqual([hoy, manana], [await contar(0, medico), await contar(1, medico)], quien);
    }
    assert.ok(await contar(0, null) + await contar(1, null) > 0);
});
test('RI-01 el reporte calcula bien los totales y las tasas', async() => {
    // Período aislado: 3 finalizadas, 1 cancelada y 1 sin cerrar. Se cargan sin triggers porque son fechas pasadas.
    const c = await pool.connect();
    try {
        await c.query('BEGIN');
        await c.query('ALTER TABLE cita_medica DISABLE TRIGGER USER');
        await c.query(`INSERT INTO cita_medica (id_paciente,id_medico,id_especialidad,fecha,hora_inicio,hora_fin,estado) VALUES
            (1,1,1,'2025-03-03','08:00','08:30','Finalizada'), (1,1,1,'2025-03-10','08:00','08:30','Finalizada'),
            (2,2,2,'2025-03-11','09:00','09:30','Finalizada'), (2,1,1,'2025-03-17','08:00','08:30','Cancelada'),
            (1,1,1,'2025-03-31','08:00','08:30','Agendada')`);
        await c.query('ALTER TABLE cita_medica ENABLE TRIGGER USER');
        await c.query('COMMIT');
    } finally { c.release(); }
    const { estado, datos } = await pedir('GET', '/reportes/indicadores?desde=2025-03-01&hasta=2025-03-31', t.admin);
    assert.equal(estado, 200);
    assert.deepEqual(datos.citas, { total: 5, agendadas: 1, finalizadas: 3, canceladas: 1, sin_cerrar: 1,
        atencion_pct: 75, cancelacion_pct: 25, pacientes_atendidos: 2 });
    assert.deepEqual(datos.especialidades.map((e) => [e.nombre, e.total]), [['Medicina General', 4], ['Pediatría', 1]]);
    assert.equal(datos.medicos.reduce((s, m) => s + m.total, 0), 5);
    const vacio = (await pedir('GET', '/reportes/indicadores?desde=2020-01-01&hasta=2020-01-31', t.admin)).datos;
    assert.deepEqual([vacio.citas.total, vacio.citas.atencion_pct], [0, null]);
});
test('RI-02 el reporte es solo del administrador, valida el período y no nombra pacientes', async() => {
    const pedirReporte = (quien, q) => pedir('GET', `/reportes/indicadores?${q}`, t[quien]);
    for (const q of ['', 'desde=2025-03-31&hasta=2025-03-01', 'desde=2025-02-30&hasta=2025-03-01', 'desde=2020-01-01&hasta=2025-01-01']) {
        assert.equal((await pedirReporte('admin', q)).estado, 400, q);
    }
    assert.equal((await pedirReporte('m1', 'desde=2025-03-01&hasta=2025-03-31')).estado, 403);
    const { datos } = await pedirReporte('admin', 'desde=2025-03-01&hasta=2025-03-31');
    assert.doesNotMatch(JSON.stringify(datos), /Pablo|Paula|Pedro|cedula/);
});
