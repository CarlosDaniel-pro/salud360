const pool = require('../db');

const estadisticas = async() => (await pool.query(`
    SELECT (SELECT COUNT(*) FROM paciente pa JOIN persona p ON p.id_persona = pa.id_persona WHERE p.estado)::int AS "pacientesAtendidos",
           (SELECT COUNT(*) FROM cita_medica WHERE fecha = CURRENT_DATE AND estado <> 'Cancelada')::int AS "citasHoy",
           (SELECT COUNT(*) FROM especialidad WHERE estado)::int AS especialidades`)).rows[0];

// Sin nombres de pacientes: el administrador no necesita saber quién se atiende.
const actividad = async() => (await pool.query(`
    SELECT 'Nueva cita programada en ' || COALESCE(e.nombre, 'consulta general') AS descripcion, c.creado_en
      FROM cita_medica c
      LEFT JOIN especialidad e ON e.id_especialidad = c.id_especialidad
     WHERE c.creado_en IS NOT NULL
     ORDER BY c.creado_en DESC LIMIT 5`)).rows;

module.exports = { estadisticas, actividad };
