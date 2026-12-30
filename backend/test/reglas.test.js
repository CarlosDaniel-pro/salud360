// Reglas de negocio de la base de datos, probadas a través de la API.
// Requiere una base de PRUEBAS cargada con todos los scripts de db/. Los datos cambian.
const test = require('node:test');
const assert = require('node:assert/strict');
if (!/prueba/i.test(process.env.DB_NAME || '')) {
    throw new Error('Por seguridad, DB_NAME debe contener la palabra "prueba".');
}
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas-automaticas-0001';
const app = require('../index');
const pool = require('../db');
const { verificarMfa } = require('./apoyo');

let servidor, base;
const t = {};
async function pedir(metodo, ruta, token, cuerpo) {
    const r = await fetch(base + ruta, {
        method: metodo,
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
    return { estado: r.status, datos: await r.json() };
}
// Un lunes dentro de varias semanas: el médico 1 atiende los lunes de 08:00 a 12:00.
function lunes(semanas) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7) + semanas * 7);
    return d.toISOString().slice(0, 10);
}
const cita = (extra) => ({ id_paciente: 1, id_medico: 1, id_especialidad: 1, fecha: lunes(3),
    hora_inicio: '08:00', hora_fin: '08:30', ...extra });
const agendar = (extra) => pedir('POST', '/citas', t.rec, cita(extra));
const rechaza = (r, texto) => { assert.equal(r.estado, 400, JSON.stringify(r.datos)); assert.match(r.datos.error, texto); };

test.before(async() => {
    servidor = app.listen(0);
    await new Promise((r) => servidor.once('listening', r));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
    for (const [n, c] of [['admin', 'admin'], ['m1', 'medico1'], ['rec', 'recepcion']]) {
        const r = await pedir('POST', '/auth/login', null, { correo: `${c}@prueba.local`, contrasena: 'Pruebas-Salud360' });
        t[n] = await verificarMfa(base, r.datos.token);
    }
});
test.after(async() => { servidor.close(); await pool.end(); });

test('PB-01 RF_06 no se agenda en el pasado, fuera de horario ni en otra especialidad', async() => {
    rechaza(await agendar({ fecha: lunes(-3) }), /anterior a hoy/);
    rechaza(await agendar({ hora_inicio: '12:00', hora_fin: '12:30' }), /fuera del horario/);
    rechaza(await agendar({ id_especialidad: 3 }), /no atiende la especialidad/);
});
test('PB-02 RF_06 no se solapan las citas del médico; dos citas seguidas sí se permiten', async() => {
    assert.equal((await agendar()).estado, 201);
    rechaza(await agendar({ id_paciente: 2, hora_inicio: '08:15', hora_fin: '08:45' }), /para este médico/);
    assert.equal((await agendar({ id_paciente: 2, hora_inicio: '08:30', hora_fin: '09:00' })).estado, 201);
});
test('PB-03 RF_06 un paciente no puede tener dos citas a la misma hora', async() => {
    await pool.query("INSERT INTO horario_medico (id_medico,dia_semana,hora_inicio,hora_fin) VALUES (2,1,'08:00','12:00')");
    rechaza(await agendar({ id_medico: 2, id_especialidad: 2 }), /para este paciente/);
});
test('PB-04 RF_06 dos transacciones a la vez no ocupan el mismo cupo', async() => {
    const [a, b] = [await pool.connect(), await pool.connect()];
    const sql = `INSERT INTO cita_medica (id_paciente,id_medico,id_especialidad,fecha,hora_inicio,hora_fin)
                 VALUES ($1,1,1,$2,'10:00','10:30')`;
    try {
        await a.query('BEGIN');
        await a.query(sql, [1, lunes(4)]);
        const segunda = b.query(sql, [2, lunes(4)]).then(() => 'aceptada', (e) => e.message);
        await new Promise((r) => setTimeout(r, 200));
        await a.query('COMMIT');
        assert.match(await segunda, /Conflicto de Agenda para este médico/);
    } finally { a.release(); b.release(); }
});
test('PB-05 RF_09 una cita cancelada libera el cupo y ya no se puede atender', async() => {
    const { datos } = await agendar({ fecha: lunes(5) });
    assert.equal((await pedir('PATCH', `/citas/${datos.id_cita}/cancelar`, t.rec)).estado, 200);
    rechaza(await pedir('PATCH', `/citas/${datos.id_cita}/atender`, t.m1), /finalizada o cancelada/);
    assert.equal((await agendar({ fecha: lunes(5), id_paciente: 2 })).estado, 201);
});
test('PB-06 RF_05 y RF_07 no se da de baja a quien tiene citas pendientes', async() => {
    rechaza(await pedir('PATCH', '/pacientes/1/desactivar', t.rec), /paciente tiene citas pendientes/);
    rechaza(await pedir('PATCH', '/medicos/1/desactivar', t.admin), /médico tiene citas pendientes/);
});
test('PB-07 RF_04 no se da de baja una especialidad en uso; una libre sí', async() => {
    rechaza(await pedir('PATCH', '/especialidades/1/desactivar', t.admin), /médicos vinculados/);
    assert.equal((await pedir('PATCH', '/especialidades/3/desactivar', t.admin)).estado, 200);
});
test('PB-08 RF_08 no se quita un horario con citas; ampliarlo sí se permite', async() => {
    rechaza(await pedir('POST', '/medicos/1/horarios', t.admin, { horarios: [] }), /citas agendadas/);
    const { rows } = await pool.query('SELECT count(*)::int n FROM horario_medico WHERE id_medico = 1');
    assert.equal(rows[0].n, 1);
    assert.equal((await pedir('POST', '/medicos/1/horarios', t.admin,
        { horarios: [{ dia_semana: 1, hora_inicio: '07:00', hora_fin: '13:00' }] })).estado, 200);
});
test('PB-09 RF_10 eliminar un historial lo oculta pero lo conserva', async() => {
    assert.equal((await pedir('DELETE', '/historial/1', t.m1)).estado, 200);
    const lista = await pedir('GET', '/historiales', t.m1);
    assert.ok(!lista.datos.some((h) => h.id === 1));
    const { rows } = await pool.query('SELECT estado FROM historial_medico WHERE id_historial = 1');
    assert.deepEqual(rows, [{ estado: false }]);
    await assert.rejects(pool.query('DELETE FROM historial_medico WHERE id_historial = 1'), /no se puede borrar/);
});
test('PB-10 RF_11 se rechazan signos vitales imposibles', async() => {
    const h = { id_paciente: 1, id_medico: 1, id_especialidad: 1, estatura: 1.7, peso: 70, motivo: 'x' };
    for (const [campo, valor, texto] of [['temperatura', 99, /temperatura/], ['estatura', 0.1, /estatura/],
        ['peso', 900, /peso/], ['frec_cardiaca', 9999, /frecuencia/], ['saturacion', 120, /saturación/]]) {
        rechaza(await pedir('POST', '/historial', t.m1, { ...h, [campo]: valor }), texto);
    }
    assert.equal((await pedir('POST', '/historial', t.m1, h)).estado, 201);
});
test('PB-11 el médico recibe sus citas cerradas solo si las pide con ?todas=true', async() => {
    const { datos } = await agendar({ fecha: lunes(6) });
    await pedir('PATCH', `/citas/${datos.id_cita}/cancelar`, t.rec);
    const ids = async(q) => (await pedir('GET', `/medico/citas/2${q}`, t.m1)).datos.map((c) => c.id);
    assert.ok(!(await ids('')).includes(datos.id_cita));
    assert.ok((await ids('?todas=true')).includes(datos.id_cita));
});
test('PB-12 editar un historial conserva sus datos y diagnósticos', async() => {
    const nuevo = await pedir('POST', '/historial', t.m1, { id_paciente: 1, id_medico: 1, id_especialidad: 1,
        estatura: 1.7, peso: 70, temperatura: 36.5, antecedentes: 'ninguno', motivo: 'x', diagnosticos: [1, 3] });
    const buscar = async() => (await pedir('GET', '/historiales', t.m1)).datos.find((h) => h.id === nuevo.datos.id_historial);
    const antes = await buscar();
    assert.equal(antes.cedula, '0100000006');
    assert.deepEqual([...antes.diagnosticos_ids].sort(), [1, 3]);
    const cambio = await pedir('PUT', `/historial/${antes.id}`, t.m1,
        { ...antes, motivo: 'y', diagnosticos: antes.diagnosticos_ids });
    assert.equal(cambio.estado, 200);
    const despues = await buscar();
    assert.equal(despues.motivo, 'y');
    for (const campo of ['peso', 'temperatura', 'antecedentes', 'diagnosticos_ids']) {
        assert.deepEqual(despues[campo], antes[campo], campo);
    }
});
test('PB-13 los cupos descuentan las citas y ofrecen la propia al reprogramar', async() => {
    const fecha = lunes(7);
    const horas = async(q = '') => (await pedir('GET', `/medicos/1/cupos?fecha=${fecha}${q}`, t.rec)).datos.map((c) => c.hora_inicio);
    assert.ok((await horas()).includes('09:00'));
    const { datos } = await agendar({ fecha, hora_inicio: '09:00', hora_fin: '09:30' });
    assert.ok(!(await horas()).includes('09:00'));
    assert.ok((await horas(`&sin=${datos.id_cita}`)).includes('09:00'));
    assert.deepEqual((await pedir('GET', `/medicos/1/cupos?fecha=${lunes(-3)}`, t.rec)).datos, []);
    assert.equal((await pedir('GET', '/medicos/1/cupos?fecha=ayer', t.rec)).estado, 400);
});
test('PB-14 la cita guarda el motivo y se reprograma validando la agenda', async() => {
    const fecha = lunes(8);
    const { datos } = await agendar({ fecha, motivo: 'Control anual' });
    await agendar({ fecha, id_paciente: 2, hora_inicio: '10:00', hora_fin: '10:30' });
    const ruta = `/citas/${datos.id_cita}`;
    rechaza(await pedir('PUT', ruta, t.rec, { fecha, hora_inicio: '10:00', hora_fin: '10:30' }), /para este médico/);
    assert.equal((await pedir('PUT', ruta, t.rec, { fecha, hora_inicio: '11:00', hora_fin: '11:30' })).estado, 200);
    const cita = (await pedir('GET', '/citas', t.rec)).datos.find((c) => c.id_cita === datos.id_cita);
    assert.deepEqual([cita.fecha, cita.hora_inicio, cita.motivo], [fecha, '11:00:00', 'Control anual']);
});
test('PB-15 RF_04 no se repite el nombre de una especialidad', async() => {
    const crear = (nombre) => pedir('POST', '/especialidades', t.admin, { nombre, descripcion: 'x' });
    rechaza(await crear(' pediatría '), /Ya existe una especialidad/);
    rechaza(await crear('   '), /Escriba el nombre/);
    const { datos } = await crear('Neurología');
    const ruta = `/especialidades/${datos.especialidad.id_especialidad}`;
    assert.equal((await pedir('PUT', ruta, t.admin, { nombre: 'Neurología', descripcion: 'y' })).estado, 200);
    rechaza(await pedir('PUT', ruta, t.admin, { nombre: 'Pediatría' }), /Ya existe/);
});

// Contraejemplos del modelo formal (modelo/), convertidos en pruebas.
test('PB-16 RF_06 no se agenda hoy en una hora que ya pasó', async() => {
    const { rows: [hoy] } = await pool.query(
        "SELECT CURRENT_DATE AS fecha, EXTRACT(ISODOW FROM CURRENT_DATE)::int AS dia, LOCALTIME > '00:00:59' AS sirve");
    assert.ok(hoy.sirve, 'Repetir después de las 00:01');
    await pool.query("INSERT INTO horario_medico (id_medico,dia_semana,hora_inicio,hora_fin) VALUES (2,$1,'00:00','24:00')", [hoy.dia]);
    rechaza(await agendar({ id_medico: 2, id_especialidad: 2, fecha: hoy.fecha, hora_inicio: '00:00', hora_fin: '00:30' }), /ya pasó/);
});
test('PB-17 RF_02 y RF_09 un médico no cierra la cita de otro al guardar un historial', async() => {
    const m2 = await verificarMfa(base, (await pedir('POST', '/auth/login', null,
        { correo: 'medico2@prueba.local', contrasena: 'Pruebas-Salud360' })).datos.token);
    const { datos } = await agendar({ fecha: lunes(9) });
    const h = { id_paciente: 1, id_especialidad: 1, estatura: 1.7, peso: 70, motivo: 'x', id_cita: datos.id_cita };
    const estado = async() => (await pool.query('SELECT estado FROM cita_medica WHERE id_cita = $1', [datos.id_cita])).rows[0].estado;
    rechaza(await pedir('POST', '/historial', m2, { ...h, id_medico: 2 }), /no corresponde/);
    rechaza(await pedir('POST', '/historial', t.m1, { ...h, id_medico: 1, id_paciente: 2 }), /no corresponde/);
    assert.equal(await estado(), 'Agendada');
    assert.equal((await pedir('POST', '/historial', t.m1, { ...h, id_medico: 1 })).estado, 201);
    assert.equal(await estado(), 'Finalizada');
});
// Inicia dos transacciones: la segunda debe esperar y ver lo que guardó la primera.
async function aLaVez(primera, segunda) {
    const [a, b] = [await pool.connect(), await pool.connect()];
    try {
        await a.query('BEGIN');
        await a.query(...primera);
        const resultado = b.query(...segunda).then(() => 'aceptada', (e) => e.message);
        await new Promise((r) => setTimeout(r, 200));
        await a.query('COMMIT');
        return await resultado;
    } finally { a.release(); b.release(); }
}
test('PB-18 RF_07 y RF_08 la baja o el cambio de horario esperan a la reserva', async() => {
    await pool.query("UPDATE cita_medica SET estado = 'Cancelada' WHERE id_medico = 2 AND estado = 'Agendada'");
    const reserva = (semanas) => [`INSERT INTO cita_medica (id_paciente,id_medico,id_especialidad,fecha,hora_inicio,hora_fin)
        VALUES (2,2,2,$1,'08:00','08:30')`, [lunes(semanas)]];
    const baja = ['UPDATE persona SET estado = false WHERE id_persona = (SELECT id_persona FROM medico WHERE id_medico = 2)'];
    const quitar = ['DELETE FROM horario_medico WHERE id_medico = 2 AND dia_semana = 1'];
    assert.match(await aLaVez(reserva(10), quitar), /citas agendadas/);
    assert.match(await aLaVez(reserva(11), baja), /citas pendientes/);
    await pool.query("UPDATE cita_medica SET estado = 'Cancelada' WHERE id_medico = 2 AND estado = 'Agendada'");
    assert.match(await aLaVez(baja, reserva(12)), /inactivo/);
    await pool.query('UPDATE persona SET estado = true WHERE id_persona = (SELECT id_persona FROM medico WHERE id_medico = 2)');
});
test('PB-19 flujo completo: registrar, agendar, atender con IMC, consultar y ocultar', async() => {
    const paciente = await pedir('POST', '/pacientes', t.rec, { cedula: '0199999991', nombres: 'Flujo', apellidos: 'Completo',
        telefono: '0990000000', fecha_nacimiento: '1990-05-10', sexo: 'F', direccion: 'Machala' });
    assert.equal(paciente.estado, 201, JSON.stringify(paciente.datos));
    const { rows: [{ id_paciente }] } = await pool.query(
        "SELECT id_paciente FROM paciente JOIN persona USING (id_persona) WHERE cedula = '0199999991'");
    const { datos } = await agendar({ id_paciente, fecha: lunes(13), motivo: 'Control' });
    const h = await pedir('POST', '/historial', t.m1, { id_paciente, id_medico: 1, id_especialidad: 1, id_cita: datos.id_cita,
        estatura: 1.7, peso: 70, motivo: 'Control', diagnosticos: [1] });
    assert.equal(h.estado, 201);
    assert.equal(Number(h.datos.imc_calculado), 24.22);
    const cita = (await pedir('GET', '/citas', t.rec)).datos.find((c) => c.id_cita === datos.id_cita);
    assert.equal(cita.estado, 'Finalizada');
    const visible = async() => (await pedir('GET', '/historiales', t.m1)).datos.some((x) => x.id === h.datos.id_historial);
    assert.ok(await visible());
    assert.equal((await pedir('DELETE', `/historial/${h.datos.id_historial}`, t.m1)).estado, 200);
    assert.ok(!await visible());
});
