const jwt = require('jsonwebtoken');

function verificarToken(req, res, next) {

    const encabezado = req.headers.authorization;

    if (!encabezado) {
        return res.status(401).json({
            mensaje: 'No se proporcionó un token'
        });
    }

    const partes = encabezado.split(' ');

    if (
        partes.length !== 2 ||
        partes[0] !== 'Bearer'
    ) {
        return res.status(401).json({
            mensaje: 'Formato de token incorrecto'
        });
    }

    try {

        const token = partes[1];

        req.usuario = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        next();

    } catch (error) {

        return res.status(401).json({
            mensaje: 'La sesión no es válida o ha expirado'
        });
    }
}

function permitirRoles(...rolesPermitidos) {

    return function(req, res, next) {

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                mensaje: 'No tiene permiso para esta operación'
            });
        }

        next();
    };
}

module.exports = {
    verificarToken,
    permitirRoles
};