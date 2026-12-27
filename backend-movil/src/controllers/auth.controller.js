const jwt = require('jsonwebtoken');

const repository =
    require('../repositories/auth.repository');

const {
    verificarContrasena
} = require('../utils/password.util');

async function iniciarSesion(req, res) {
    try {
        const correoElectronico =
            typeof req.body.correoElectronico === 'string' ?
            req.body.correoElectronico
            .trim()
            .toLowerCase() :
            '';

        const password =
            typeof req.body.password === 'string' ?
            req.body.password :
            '';

        if (!correoElectronico || !password) {
            return res.status(400).json({
                mensaje: 'Debe ingresar el correo y la contraseña'
            });
        }

        const usuarioEncontrado =
            await repository.buscarUsuario(
                correoElectronico
            );

        if (!usuarioEncontrado) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        const claveCorrecta =
            await verificarContrasena(
                password,
                usuarioEncontrado.contrasena
            );

        if (!claveCorrecta) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error(
                'JWT_SECRET no está configurado'
            );
        }

        const datosToken = {
            idUsuario: usuarioEncontrado.id_usuario,

            idPersona: usuarioEncontrado.id_persona,

            idMedico: usuarioEncontrado.id_medico,

            idRecepcionista: usuarioEncontrado.id_recepcionista,

            rol: usuarioEncontrado.rol
        };

        const token = jwt.sign(
            datosToken,
            process.env.JWT_SECRET, {
                expiresIn: process.env.JWT_EXPIRES_IN ||
                    '8h'
            }
        );

        return res.json({
            mensaje: 'Inicio de sesión correcto',

            token,

            usuario: {
                idUsuario: usuarioEncontrado.id_usuario,

                idPersona: usuarioEncontrado.id_persona,

                correoElectronico: usuarioEncontrado
                    .correo_electronico,

                nombres: usuarioEncontrado.nombres,

                apellidos: usuarioEncontrado.apellidos,

                telefono: usuarioEncontrado.telefono,

                rol: usuarioEncontrado.rol,

                idMedico: usuarioEncontrado.id_medico,

                idRecepcionista: usuarioEncontrado
                    .id_recepcionista
            }
        });

    } catch (error) {
        console.error(
            'Error al iniciar sesión:',
            error
        );

        return res.status(500).json({
            mensaje: 'Error interno al iniciar sesión'
        });
    }
}

async function obtenerPerfil(req, res) {
    try {
        const perfil =
            await repository.buscarPerfil(
                req.usuario.idUsuario
            );

        if (!perfil) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.json({
            perfil
        });

    } catch (error) {
        console.error(
            'Error al consultar el perfil:',
            error
        );

        return res.status(500).json({
            mensaje: 'Error al consultar el perfil'
        });
    }
}

module.exports = {
    iniciarSesion,
    obtenerPerfil
};