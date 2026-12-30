const pool = require('../db');

const buscar = async(idUsuario) => (await pool.query(
    'SELECT secreto, activo FROM mfa_usuario WHERE id_usuario = $1', [idUsuario])).rows[0];

// Guarda un secreto por confirmar. Nunca reemplaza uno que ya está activo.
const proponer = async(idUsuario, secreto) => (await pool.query(`
    INSERT INTO mfa_usuario (id_usuario, secreto) VALUES ($1, $2)
    ON CONFLICT (id_usuario) DO UPDATE SET secreto = $2, creado_en = now() WHERE NOT mfa_usuario.activo`,
    [idUsuario, secreto])).rowCount > 0;

// Consume el código. Si dos peticiones traen el mismo, solo una lo consigue.
const consumir = async(idUsuario, secreto, paso) => (await pool.query(`
    UPDATE mfa_usuario SET ultimo_paso = $3, activo = true, activado_en = COALESCE(activado_en, now())
     WHERE id_usuario = $1 AND secreto = $2 AND ultimo_paso < $3`, [idUsuario, secreto, paso])).rowCount > 0;

const restablecer = async(idUsuario) => (await pool.query(
    'DELETE FROM mfa_usuario WHERE id_usuario = $1', [idUsuario])).rowCount > 0;

module.exports = { buscar, proponer, consumir, restablecer };
