const pool = require('../db');

const estadisticas = async() => (await pool.query(`
    SELECT (SELECT COUNT(*) FROM paciente)::int AS "pacientesAtendidos",
           (SELECT COUNT(*) FROM cita_medica WHERE fecha = CURRENT_DATE)::int AS "citasHoy",
           (SELECT COUNT(*) FROM especialidad)::int AS especialidades`)).rows[0];

const actividad = async() => (await pool.query(`
    SELECT 'Nueva cita programada para el paciente ' || p.nombres || ' ' || p.apellidos AS descripcion, c.creado_en
      FROM cita_medica c
      JOIN paciente pa ON pa.id_paciente = c.id_paciente
      JOIN persona p ON p.id_persona = pa.id_persona
     WHERE c.creado_en IS NOT NULL
     ORDER BY c.creado_en DESC LIMIT 5`)).rows;

module.exports = { estadisticas, actividad };
