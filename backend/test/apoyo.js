// Funciones compartidas por las pruebas. Solo para bases de PRUEBA.
const jwt = require('jsonwebtoken');
const pool = require('../db');
const mfa = require('../seguridad/mfa');

const CLAVE = 'Pruebas-Salud360';
async function enviar(base, ruta, token, cuerpo) {
    const r = await fetch(base + ruta, { method: 'POST', body: JSON.stringify(cuerpo),
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` } });
    return { estado: r.status, datos: await r.json() };
}
// Hace el recorrido real del usuario: registra una aplicación de códigos y verifica el primero.
async function verificarMfa(base, token) {
    await pool.query('DELETE FROM mfa_usuario WHERE id_usuario = $1', [jwt.decode(token).id_usuario]);
    const { datos: { secreto } } = await enviar(base, '/mfa/activar', token, { contrasena: CLAVE });
    const r = await enviar(base, '/mfa/verificar', token, { codigo: mfa.codigo(secreto, mfa.pasoActual()) });
    if (r.estado !== 200) throw new Error(`No se verificó la MFA: ${JSON.stringify(r.datos)}`);
    return r.datos.token;
}
module.exports = { CLAVE, enviar, verificarMfa };
