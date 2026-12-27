const pool =
    require('../config/connection');

const consultaBase = `
    SELECT
        c.id_cita,
        c.id_medico,
        c.id_paciente,
        c.id_especialidad,
        c.fecha,
        c.hora_inicio,
        c.hora_fin,

        c.observaciones AS motivo,

        c.estado,

        NULL::text AS observaciones,

        c.creado_en,

        pm.nombres AS medico_nombres,
        pm.apellidos AS medico_apellidos,
        pm.telefono AS medico_telefono,

        pp.nombres AS paciente_nombres,
        pp.apellidos AS paciente_apellidos,
        pp.telefono AS paciente_telefono,

        e.nombre AS especialidad

    FROM public.cita_medica c

    INNER JOIN public.medico m
        ON m.id_medico = c.id_medico

    INNER JOIN public.persona pm
        ON pm.id_persona = m.id_persona

    INNER JOIN public.paciente pa
        ON pa.id_paciente = c.id_paciente

    INNER JOIN public.persona pp
        ON pp.id_persona = pa.id_persona

    LEFT JOIN public.especialidad e
        ON e.id_especialidad =
           c.id_especialidad
`;

async function listarPorMedico(
    idMedico
) {

    const consulta = `
        ${consultaBase}

        WHERE c.id_medico = $1

        ORDER BY
            c.fecha DESC,
            c.hora_inicio DESC;
    `;

    const resultado = await pool.query(
        consulta, [idMedico]
    );

    return resultado.rows;
}

async function listarTodas() {

    const consulta = `
        ${consultaBase}

        ORDER BY
            c.fecha DESC,
            c.hora_inicio DESC;
    `;

    const resultado =
        await pool.query(consulta);

    return resultado.rows;
}

module.exports = {
    listarPorMedico,
    listarTodas
};