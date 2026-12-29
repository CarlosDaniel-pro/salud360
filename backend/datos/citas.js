const pool = require('../db');

const CAMPOS = `
    SELECT c.id_cita, c.id_cita AS id, c.fecha, c.hora_inicio, c.hora_fin, c.estado, c.observaciones,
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

const agendar = async(c) => (await pool.query(
    `INSERT INTO cita_medica (id_paciente, id_medico, id_especialidad, fecha, hora_inicio, hora_fin, observaciones)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_cita`,
    [c.id_paciente, c.id_medico, c.id_especialidad, c.fecha, c.hora_inicio, c.hora_fin, c.observaciones])).rows[0].id_cita;
const reprogramar = async(id, c) => (await pool.query(
    `UPDATE cita_medica SET fecha = $1, hora_inicio = $2, hora_fin = $3 WHERE id_cita = $4
     RETURNING id_cita, fecha, hora_inicio, hora_fin`,
    [c.fecha, c.hora_inicio, c.hora_fin, id])).rows[0];
const cambiarEstado = async(id, estado) => (await pool.query(
    'UPDATE cita_medica SET estado = $1 WHERE id_cita = $2', [estado, id])).rowCount > 0;

module.exports = { listar, deHoy, delMedico, agendar, reprogramar, cambiarEstado };
