const repository =
    require('../repositories/citas.repository');

async function obtenerCitas(req, res) {

    try {

        const usuario = req.usuario;

        let citas = [];

        if (usuario.rol === 'MEDICO') {

            if (!usuario.idMedico) {

                return res.status(400).json({
                    mensaje: 'El usuario no tiene un médico asociado'
                });
            }

            citas =
                await repository.listarPorMedico(
                    usuario.idMedico
                );

        } else if (
            usuario.rol === 'RECEPCIONISTA'
        ) {

            citas =
                await repository.listarTodas();

        } else {

            return res.status(403).json({
                mensaje: 'No tiene permiso para consultar citas'
            });
        }

        res.json({

            mensaje: 'Citas consultadas correctamente',

            rol: usuario.rol,

            total: citas.length,

            citas: citas
        });

    } catch (error) {

        console.error(
            'Error al consultar las citas:',
            error
        );

        res.status(500).json({
            mensaje: 'Error al consultar las citas'
        });
    }
}

module.exports = {
    obtenerCitas
};