const repository =
    require('../repositories/especialidades.repository');

async function obtenerEspecialidades(req, res) {

    try {

        const especialidades =
            await repository.listarEspecialidades();

        res.json({
            mensaje: 'Especialidades consultadas correctamente',
            total: especialidades.length,
            especialidades: especialidades
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar especialidades',
            error: error.message
        });
    }
}

module.exports = {
    obtenerEspecialidades
};