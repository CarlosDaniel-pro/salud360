const pool = require('../db');

// Avisa al médico de la cita y, si se cancela, también a la recepción.
const avisar = (bd, idCita, tipo, idActor) => bd.query(`
    INSERT INTO notificacion (id_usuario, id_cita, tipo, fecha, hora_inicio)
    SELECT u.id_usuario, c.id_cita, $2::varchar, c.fecha, c.hora_inicio
      FROM cita_medica c
      JOIN medico m ON m.id_medico = c.id_medico
      JOIN usuario u ON u.id_usuario = m.id_usuario OR ($2::varchar = 'Cancelada' AND u.rol_usuario = 'Recepcionista')
      JOIN persona p ON p.id_persona = u.id_persona
     WHERE c.id_cita = $1 AND p.estado AND u.id_usuario IS DISTINCT FROM $3::integer`, [idCita, tipo, idActor ?? null]);

const listar = async(idUsuario) => (await pool.query(`
    SELECT n.id_notificacion AS id, n.id_cita, n.tipo, n.fecha, to_char(n.hora_inicio, 'HH24:MI') AS hora,
           n.leida, n.creado_en, pp.nombres || ' ' || pp.apellidos AS paciente,
           pm.nombres || ' ' || pm.apellidos AS medico
      FROM notificacion n
      JOIN cita_medica c ON c.id_cita = n.id_cita
      JOIN paciente pa ON pa.id_paciente = c.id_paciente
      JOIN persona pp ON pp.id_persona = pa.id_persona
      JOIN medico m ON m.id_medico = c.id_medico
      JOIN persona pm ON pm.id_persona = m.id_persona
     WHERE n.id_usuario = $1 ORDER BY n.id_notificacion DESC LIMIT 30`, [idUsuario])).rows;

// Citas pendientes de hoy y mañana: las del médico, o todas si es la recepción.
const resumen = async(idUsuario, idMedico) => (await pool.query(`
    SELECT (SELECT count(*) FROM notificacion WHERE id_usuario = $1 AND NOT leida)::int AS no_leidas,
           count(*) FILTER (WHERE fecha = CURRENT_DATE)::int AS citas_hoy,
           count(*) FILTER (WHERE fecha = CURRENT_DATE + 1)::int AS citas_manana
      FROM cita_medica
     WHERE estado = 'Agendada' AND fecha BETWEEN CURRENT_DATE AND CURRENT_DATE + 1
       AND ($2::integer IS NULL OR id_medico = $2)`, [idUsuario, idMedico])).rows[0];

// Solo hasta la última que el usuario vio: una que llegue después sigue sin leer.
const marcarLeidas = async(idUsuario, hasta) => (await pool.query(
    'UPDATE notificacion SET leida = true WHERE id_usuario = $1 AND id_notificacion <= $2 AND NOT leida',
    [idUsuario, hasta])).rowCount;

module.exports = { avisar, listar, resumen, marcarLeidas };
