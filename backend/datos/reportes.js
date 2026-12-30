const pool = require('../db');

// Indicadores de un período, sin nombres de pacientes (RF_03).
// Las tasas usan solo citas cerradas: una cita futura todavía no se atendió ni se canceló.
const ESTADOS = `
    count(*)::int AS total,
    count(*) FILTER (WHERE c.estado = 'Agendada')::int AS agendadas,
    count(*) FILTER (WHERE c.estado = 'Finalizada')::int AS finalizadas,
    count(*) FILTER (WHERE c.estado = 'Cancelada')::int AS canceladas,
    count(*) FILTER (WHERE c.estado = 'Agendada' AND c.fecha < CURRENT_DATE)::int AS sin_cerrar,
    round(100.0 * count(*) FILTER (WHERE c.estado = 'Finalizada')
        / NULLIF(count(*) FILTER (WHERE c.estado IN ('Finalizada', 'Cancelada')), 0), 1)::float AS atencion_pct,
    round(100.0 * count(*) FILTER (WHERE c.estado = 'Cancelada')
        / NULLIF(count(*) FILTER (WHERE c.estado IN ('Finalizada', 'Cancelada')), 0), 1)::float AS cancelacion_pct`;
const EN_PERIODO = 'c.fecha BETWEEN $1::date AND $2::date';

const indicadores = async(desde, hasta) => {
    const filas = async(sql) => (await pool.query(sql, [desde, hasta])).rows;
    const [[citas], especialidades, medicos, [seguridad]] = await Promise.all([
        filas(`SELECT ${ESTADOS}, count(DISTINCT c.id_paciente) FILTER (WHERE c.estado = 'Finalizada')::int AS pacientes_atendidos
                 FROM cita_medica c WHERE ${EN_PERIODO}`),
        filas(`SELECT COALESCE(e.nombre, 'Sin especialidad') AS nombre, ${ESTADOS}
                 FROM cita_medica c LEFT JOIN especialidad e ON e.id_especialidad = c.id_especialidad
                WHERE ${EN_PERIODO} GROUP BY e.id_especialidad ORDER BY total DESC, nombre`),
        filas(`SELECT p.nombres || ' ' || p.apellidos AS nombre, ${ESTADOS}
                 FROM cita_medica c JOIN medico m ON m.id_medico = c.id_medico JOIN persona p ON p.id_persona = m.id_persona
                WHERE ${EN_PERIODO} GROUP BY m.id_medico, p.id_persona ORDER BY total DESC, nombre`),
        filas(`SELECT count(*) FILTER (WHERE evento = 'LOGIN_CORRECTO')::int AS ingresos,
                      count(*) FILTER (WHERE evento = 'LOGIN_FALLIDO')::int AS ingresos_fallidos,
                      count(*) FILTER (WHERE evento = 'LOGIN_BLOQUEADO')::int AS bloqueos,
                      count(*) FILTER (WHERE evento IN ('ACCESO_DENEGADO', 'ACCESO_SIN_SESION'))::int AS accesos_rechazados,
                      count(*) FILTER (WHERE evento = 'OPERACION_CRITICA')::int AS operaciones_criticas,
                      count(*) FILTER (WHERE evento = 'MFA_CORRECTA' AND ruta ILIKE '/api/mfa/verificar%')::int AS mfa_correctas,
                      count(*) FILTER (WHERE evento = 'MFA_FALLIDA')::int AS mfa_fallidas
                 FROM auditoria WHERE fecha >= $1::date AND fecha < $2::date + 1`)
    ]);
    return { desde, hasta, citas, especialidades, medicos, seguridad };
};

module.exports = { indicadores };
