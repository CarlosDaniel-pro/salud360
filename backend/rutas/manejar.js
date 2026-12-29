// Errores que produce un dato mal enviado: restricciones, tipos y reglas de la base.
const esDatoInvalido = (codigo) => /^(22|23)/.test(codigo || '') || codigo === 'P0001';

// Envuelve cada ruta: responde los errores en un solo lugar y nunca deja la petición abierta.
// protegerErrores decide qué parte del mensaje puede ver el usuario.
const manejar = (accion) => async(req, res) => {
    try {
        await accion(req, res);
    } catch (error) {
        console.error('ERROR', req.method, req.baseUrl + req.path, error.code || error.name);
        res.status(error.estado || (esDatoInvalido(error.code) ? 400 : 500)).json({ error: error.message });
    }
};

function noEncontrado(mensaje) {
    return Object.assign(new Error(mensaje), { estado: 404 });
}

module.exports = { manejar, noEncontrado };
