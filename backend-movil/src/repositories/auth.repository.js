const pool = require('../config/connection');

async function buscarUsuario(correoElectronico) {

    const consulta = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.correo_electronico,
            u.contrasena,
            UPPER(u.rol_usuario) AS rol,

            p.nombres,
            p.apellidos,
            p.telefono,

            m.id_medico,
            r.id_recepcionista

        FROM public.usuario u

        INNER JOIN public.persona p
            ON p.id_persona = u.id_persona

        LEFT JOIN public.medico m
            ON m.id_usuario = u.id_usuario

        LEFT JOIN public.recepcionista r
            ON r.id_usuario = u.id_usuario

        WHERE LOWER(u.correo_electronico) = LOWER($1)
          AND p.estado = true
          AND UPPER(u.rol_usuario) IN (
              'MEDICO',
              'RECEPCIONISTA'
          )

        LIMIT 1;
    `;

    const resultado = await pool.query(
        consulta, [correoElectronico]
    );

    return resultado.rows[0];
}

async function buscarPerfil(idUsuario) {

    const consulta = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.correo_electronico,
            UPPER(u.rol_usuario) AS rol,

            p.cedula,
            p.nombres,
            p.apellidos,
            p.telefono,

            m.id_medico,
            m.numero_licencia,

            r.id_recepcionista

        FROM public.usuario u

        INNER JOIN public.persona p
            ON p.id_persona = u.id_persona

        LEFT JOIN public.medico m
            ON m.id_usuario = u.id_usuario

        LEFT JOIN public.recepcionista r
            ON r.id_usuario = u.id_usuario

        WHERE u.id_usuario = $1
          AND p.estado = true
          AND UPPER(u.rol_usuario) IN (
              'MEDICO',
              'RECEPCIONISTA'
          )

        LIMIT 1;
    `;

    const resultado = await pool.query(
        consulta, [idUsuario]
    );

    return resultado.rows[0];
}

module.exports = {
    buscarUsuario,
    buscarPerfil
};