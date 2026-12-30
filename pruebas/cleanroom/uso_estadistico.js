// Certificación Cleanroom: operaciones al azar según un perfil de uso supuesto.
// Después de cada una se comprueban las propiedades del modelo formal.
// Uso, desde backend/: DB_NAME=..._prueba node ../pruebas/cleanroom/uso_estadistico.js [operaciones] [semilla]
const path = require('path');
const B = path.join(__dirname, '..', '..', 'backend');
if (!/prueba/i.test(process.env.DB_NAME || '')) throw new Error('DB_NAME debe contener "prueba": los datos cambian.');
process.env.JWT_SECRET ||= 'secreto-solo-para-pruebas-automaticas-0001';
const app = require(path.join(B, 'index'));
const pool = require(path.join(B, 'db'));
const { verificarMfa } = require(path.join(B, 'test', 'apoyo'));

const TOTAL = Number(process.argv[2]) || 3000;
const semilla = Number(process.argv[3]) || 2026;
let s = semilla;
const azar = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const uno = (lista) => lista[Math.floor(azar() * lista.length)];

// Perfil de uso (%). Es una suposición: la clínica no tiene datos reales de uso.
const PERFIL = [['agendar', 35], ['reprogramar', 10], ['atender', 15], ['cancelar', 12], ['historial con cita', 12],
    ['historial sin cita', 5], ['editar historial', 4], ['ocultar historial', 3], ['baja de médico', 2], ['cambiar horario', 2]];
const elegir = () => { let r = azar() * 100; for (const [n, p] of PERFIL) if ((r -= p) < 0) return n; return 'agendar'; };

const PROPIEDADES = {
    'Citas sin cruces (RF_06)': `SELECT count(*) FROM cita_medica a JOIN cita_medica b ON a.id_cita < b.id_cita AND a.fecha = b.fecha
        AND a.hora_inicio < b.hora_fin AND a.hora_fin > b.hora_inicio AND (a.id_medico = b.id_medico OR a.id_paciente = b.id_paciente)
        WHERE a.estado = 'Agendada' AND b.estado = 'Agendada'`,
    'Sin citas pendientes con médicos inactivos (RF_07)': `SELECT count(*) FROM cita_medica JOIN medico USING (id_medico)
        JOIN persona p USING (id_persona) WHERE cita_medica.estado = 'Agendada' AND fecha >= CURRENT_DATE AND NOT p.estado`,
    'El historial y su cita son del mismo médico (RF_02)': `SELECT count(*) FROM historial_medico h JOIN cita_medica c USING (id_cita)
        WHERE h.id_medico <> c.id_medico OR h.id_paciente <> c.id_paciente`
};

(async() => {
    const servidor = app.listen(0);
    await new Promise((r) => servidor.once('listening', r));
    const base = `http://127.0.0.1:${servidor.address().port}/api`;
    const pedir = async(metodo, ruta, token, cuerpo) => {
        const r = await fetch(base + ruta, { method: metodo, body: cuerpo && JSON.stringify(cuerpo),
            headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) } });
        return { estado: r.status, datos: await r.json() };
    };
    const t = {};
    for (const [n, c] of [['A', 'admin'], ['1', 'medico1'], ['2', 'medico2'], ['R', 'recepcion']]) {
        t[n] = await verificarMfa(base, (await pedir('POST', '/auth/login', null, { correo: `${c}@prueba.local`, contrasena: 'Pruebas-Salud360' })).datos.token);
    }
    const sql = async(q, p) => (await pool.query(q, p)).rows;
    await sql('DELETE FROM horario_medico h WHERE NOT EXISTS (SELECT 1 FROM cita_medica c WHERE c.id_medico = h.id_medico)');
    await sql(`INSERT INTO horario_medico (id_medico, dia_semana, hora_inicio, hora_fin)
               SELECT m, d, '00:00', '24:00' FROM generate_series(1, 2) m, generate_series(1, 7) d`);
    const fechas = (await sql('SELECT (CURRENT_DATE + g)::date AS f FROM generate_series(-1, 5) g')).map((x) => x.f);
    const turno = () => { const h = Math.floor(azar() * 47); const f = (m) => `${String(Math.floor(m / 2)).padStart(2, '0')}:${m % 2 ? '30' : '00'}`;
        return { fecha: uno(fechas), hora_inicio: f(h), hora_fin: f(h + 1) }; };

    const cuenta = {}; const fallas = [];
    let cerradas = new Map(); let creados = 0;
    for (let n = 1; n <= TOTAL; n++) {
        const op = elegir();
        const citas = await sql('SELECT id_cita, estado, id_medico, id_paciente FROM cita_medica ORDER BY id_cita DESC LIMIT 40');
        const historiales = await sql('SELECT id_historial FROM historial_medico ORDER BY id_historial DESC LIMIT 20');
        const cita = uno(citas); const h = uno(historiales); const m = uno([1, 2]); const p = uno([1, 2]); const cu = turno();
        const clinico = { id_paciente: p, id_medico: m, id_especialidad: m, estatura: 1.7, peso: 70, motivo: 'uso' };
        const [antes] = await sql("SELECT CURRENT_DATE AS hoy, to_char(LOCALTIME, 'HH24:MI') AS hora");
        const r = await ({
            agendar: () => pedir('POST', '/citas', uno([t.R, t[m]]), { id_paciente: p, id_medico: m, id_especialidad: m, ...cu }),
            reprogramar: () => pedir('PUT', `/citas/${cita.id_cita}`, uno([t.R, t.R, t[m]]), cu),
            atender: () => pedir('PATCH', `/citas/${cita.id_cita}/atender`, t[m]),
            cancelar: () => pedir('PATCH', `/citas/${cita.id_cita}/cancelar`, uno([t.R, t[m]])),
            'historial con cita': () => pedir('POST', '/historial', t[m], { ...clinico, id_cita: cita.id_cita, ...(azar() < 0.6 && { id_paciente: cita.id_paciente }) }),
            'historial sin cita': () => pedir('POST', '/historial', t[m], clinico),
            'editar historial': () => pedir('PUT', `/historial/${h.id_historial}`, t[m], clinico),
            'ocultar historial': () => pedir('DELETE', `/historial/${h.id_historial}`, t[m]),
            'baja de médico': () => pedir('PATCH', `/medicos/${m}/desactivar`, t.A),
            'cambiar horario': () => pedir('POST', `/medicos/${m}/horarios`, t.A, { horarios: [1, 2, 3, 4, 5, 6, 7]
                .filter(() => azar() < 0.8).map((d) => ({ dia_semana: d, hora_inicio: '00:00', hora_fin: '23:59' })) })
        })[op]();
        const x = cuenta[op] ||= { total: 0, aceptadas: 0, rechazadas: 0 };
        x.total++; r.estado < 400 ? x.aceptadas++ : x.rechazadas++;
        const falla = (propiedad) => fallas.push({ n, op, propiedad, estado: r.estado });

        if (r.estado >= 500) falla('Sin errores internos');
        if (r.estado < 400 && ['agendar', 'reprogramar'].includes(op)
            && (cu.fecha < antes.hoy || (cu.fecha === antes.hoy && cu.hora_inicio < antes.hora))) falla('Sin citas en el pasado (RF_06)');
        for (const [nombre, consulta] of Object.entries(PROPIEDADES)) if (Number((await sql(consulta))[0].count) > 0) falla(nombre);
        const ahora = new Map((await sql("SELECT id_cita, row_to_json(c)::text AS v FROM cita_medica c WHERE estado <> 'Agendada'")).map((f) => [f.id_cita, f.v]));
        for (const [id, v] of cerradas) if (ahora.get(id) !== v) falla('Una cita cerrada no cambia (RF_09)');
        cerradas = ahora;
        const total = Number((await sql('SELECT count(*) FROM historial_medico'))[0].count);
        if (total < creados) falla('Ningún historial desaparece (RF_10)');
        creados = total;
        // Se reactiva al médico para que la prueba continúe.
        if (op === 'baja de médico') await sql('UPDATE persona SET estado = true WHERE id_persona = (SELECT id_persona FROM medico WHERE id_medico = $1)', [m]);
    }
    console.log(`Operaciones: ${TOTAL}. Semilla: ${semilla}`);
    console.log('Operación'.padEnd(20), 'Total'.padStart(6), 'Aceptadas'.padStart(10), 'Rechazadas'.padStart(11));
    for (const [n] of PERFIL) if (cuenta[n]) console.log(n.padEnd(20), String(cuenta[n].total).padStart(6), String(cuenta[n].aceptadas).padStart(10), String(cuenta[n].rechazadas).padStart(11));
    const con = new Set(fallas.map((f) => f.n)).size;
    console.log(`\nOperaciones después de las cuales no se cumplía alguna propiedad: ${con}`);
    const porTipo = {}; for (const f of fallas) (porTipo[f.propiedad] ||= []).push(f.n);
    for (const [k, v] of Object.entries(porTipo)) console.log(`  ${k}: primera en la operación ${v[0]}`);
    if (!con) console.log(`Con 95 % de confianza, la tasa de fallo es menor a ${(300 / TOTAL).toFixed(2).replace('.', ',')} % para este perfil (regla de tres).`);
    servidor.close(); await pool.end();
    process.exitCode = con ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(2); });
