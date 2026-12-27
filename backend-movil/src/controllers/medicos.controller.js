const repository =
    require('../repositories/medicos.repository');

async function obtenerMedicos(req, res) {

    try {

        const medicos = await repository.listarMedicos();

        res.json({
            mensaje: 'Médicos consultados correctamente',
            total: medicos.length,
            medicos: medicos
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar médicos',
            error: error.message
        });
    }
}

async function obtenerHorarios(req, res) {

    try {

        const idMedico = Number(req.params.id);
        const horarios = await repository.obtenerHorarios(idMedico);

        res.json({
            mensaje: 'Horarios consultados correctamente',
            total: horarios.length,
            horarios: horarios
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar horarios',
            error: error.message
        });
    }
}

module.exports = {
    obtenerMedicos,
    obtenerHorarios
};