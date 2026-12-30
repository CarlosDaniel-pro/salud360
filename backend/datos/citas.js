const pool = require('../db');
const { transaccion } = require('../db');
const { avisar } = require('./notificaciones');

const CAMPOS = `
    SELECT c.id_cita, c.id_cita AS id, c.fecha, c.hora_inicio, c.hora_fin, c.estado, c.motivo, c.observaciones,
           c.id_paciente, c.id_medico, c.id_especialidad,
           pp.nombres || ' ' || pp.apellidos AS paciente,
           pm.nombres || ' ' || pm.apellidos AS medico,
           e.nombre AS especialidad
      FROM cita_medica c
      JOIN paciente pa ON pa.id_paciente = c.id_paciente
      JOIN persona pp ON pp.id_persona = pa.id_persona
      JOIN medico m ON m.id_medico = c.id_medico
      JOIN persona pm ON pm.id_persona = m.id_persona
      LEFT JOIN especialidad e ON e.id_especialidad = c.id_especialidad`;

const listar = async() => (await pool.query(`${CAMPOS} ORDER BY c.fecha DESC, c.hora_inicio`)).rows;
const deHoy = async() => (await pool.query(
    `${CAMPOS} WHERE c.fecha = CURRENT_DATE ORDER BY c.hora_inicio`)).rows;
const delMedico = async(idUsuario, todas) => (await pool.query(
    `${CAMPOS} WHERE m.id_usuario = $1 AND ($2 OR c.estado = 'Agendada') ORDER BY c.fecha, c.hora_inicio`,
    [idUsuario, todas])).rows;

// Cada cambio y sus avisos se guardan juntos. idActor es quien lo hace: no se avisa a sí mismo.
const agendar = (c, idActor) => transaccion(async(bd) => {
    const { rows: [cita] } = await bd.query(
        `INSERT INTO cita_medica (id_paciente, id_medico, id_especialidad, fecha, hora_inicio, hora_fin, motivo, observaciones)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id_cita`,
        [c.id_paciente, c.id_medico, c.id_especialidad, c.fecha, c.hora_inicio, c.hora_fin, c.motivo, c.observaciones]);
    await avisar(bd, cita.id_cita, 'Agendada', idActor);
    return cita.id_cita;
});
const reprogramar = (id, c, idActor) => transaccion(async(bd) => {
    const { rows: [cita] } = await bd.query(
        `UPDATE cita_medica SET fecha = $1, hora_inicio = $2, hora_fin = $3 WHERE id_cita = $4
         RETURNING id_cita, fecha, hora_inicio, hora_fin`,
        [c.fecha, c.hora_inicio, c.hora_fin, id]);
    if (cita) await avisar(bd, id, 'Reprogramada', idActor);
    return cita;
});
const cambiarEstado = (id, estado, idActor) => transaccion(async(bd) => {
    const { rowCount } = await bd.query('UPDATE cita_medica SET estado = $1 WHERE id_cita = $2', [estado, id]);
    if (rowCount > 0 && estado === 'Cancelada') await avisar(bd, id, estado, idActor);
    return rowCount > 0;
});

// Horario del médico, citas que ocupan ese día y hora actual de la base.
const agendaDelDia = async(idMedico, fecha, dia) => {
    const [bloques, ocupadas, reloj] = await Promise.all([
        pool.query(`SELECT hora_inicio, hora_fin FROM horario_medico
                     WHERE id_medico = $1 AND dia_semana = $2 ORDER BY hora_inicio`, [idMedico, dia]),
        pool.query(`SELECT id_cita, hora_inicio, hora_fin FROM cita_medica
                     WHERE id_medico = $1 AND fecha = $2 AND estado = 'Agendada'`, [idMedico, fecha]),
        pool.query("SELECT CURRENT_DATE AS hoy, to_char(LOCALTIME, 'HH24:MI') AS hora")
    ]);
    return { bloques: bloques.rows, ocupadas: ocupadas.rows, ...reloj.rows[0] };
};

module.exports = { agendaDelDia, listar, deHoy, delMedico, agendar, reprogramar, cambiarEstado };
