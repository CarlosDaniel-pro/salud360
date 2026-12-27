const pool =
    require('../config/connection');

async function listarMedicos() {

    const consulta = `
        SELECT
            m.id_medico,

            p.nombres,
            p.apellidos,
            p.telefono,

            u.correo_electronico AS correo,

            m.numero_licencia,

            COALESCE(
                STRING_AGG(
                    DISTINCT e.nombre,
                    ', '
                ),
                'Sin especialidad'
            ) AS especialidades

        FROM public.medico m

        INNER JOIN public.persona p
            ON p.id_persona = m.id_persona

        INNER JOIN public.usuario u
            ON u.id_usuario = m.id_usuario

        LEFT JOIN public.medico_especialidad me
            ON me.id_medico = m.id_medico

        LEFT JOIN public.especialidad e
            ON e.id_especialidad =
               me.id_especialidad
            AND e.estado = true

        WHERE p.estado = true

        GROUP BY
            m.id_medico,
            p.nombres,
            p.apellidos,
            p.telefono,
            u.correo_electronico,
            m.numero_licencia

        ORDER BY
            p.nombres,
            p.apellidos;
    `;

    const resultado =
        await pool.query(consulta);

    return resultado.rows;
}

async function obtenerHorarios(
    idMedico
) {

    const consulta = `
        SELECT
            id_horario,
            dia_semana,
            hora_inicio,
            hora_fin,

            duracion AS duracion_cita

        FROM public.horario_medico

        WHERE id_medico = $1

        ORDER BY
            dia_semana,
            hora_inicio;
    `;

    const resultado = await pool.query(
        consulta, [idMedico]
    );

    return resultado.rows;
}

module.exports = {
    listarMedicos,
    obtenerHorarios
};