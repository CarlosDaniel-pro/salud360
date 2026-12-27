const pool =
    require('../config/connection');

async function listarEspecialidades() {

    const consulta = `
        SELECT
            id_especialidad,

            nombre AS nombres,

            descripcion,
            estado

        FROM public.especialidad

        WHERE estado = true

        ORDER BY nombre;
    `;

    const resultado =
        await pool.query(consulta);

    return resultado.rows;
}

module.exports = {
    listarEspecialidades
};