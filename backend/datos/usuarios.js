const pool = require('../db');

const porCorreo = async(correo) => (await pool.query(`
    SELECT u.id_usuario, u.correo_electronico, u.contrasena, u.rol_usuario, p.estado, p.nombres, p.apellidos
      FROM usuario u JOIN persona p ON p.id_persona = u.id_persona
     WHERE LOWER(u.correo_electronico) = $1`, [correo])).rows[0];

const porId = async(id) => (await pool.query(
    'SELECT correo_electronico, contrasena FROM usuario WHERE id_usuario = $1', [id])).rows[0];

module.exports = { porCorreo, porId };
