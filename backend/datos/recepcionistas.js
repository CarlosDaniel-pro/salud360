const bcrypt = require('bcryptjs');
const pool = require('../db');
const { transaccion } = require('../db');

const listar = async() => (await pool.query(`
    SELECT r.id_recepcionista AS id, r.id_usuario, p.cedula, p.nombres, p.apellidos,
           u.correo_electronico AS correo, p.telefono, p.estado,
           EXISTS (SELECT 1 FROM mfa_usuario f WHERE f.id_usuario = u.id_usuario AND f.activo) AS mfa
      FROM recepcionista r
      JOIN usuario u ON u.id_usuario = r.id_usuario
      JOIN persona p ON p.id_persona = u.id_persona
     ORDER BY p.apellidos, p.nombres`)).rows;

const perfil = async(idUsuario) => (await pool.query(`
    SELECT p.nombres, p.apellidos, p.cedula, p.telefono
      FROM recepcionista r
      JOIN usuario u ON u.id_usuario = r.id_usuario
      JOIN persona p ON p.id_persona = u.id_persona
     WHERE u.id_usuario = $1`, [idUsuario])).rows[0];

const crear = async(r) => {
    const clave = await bcrypt.hash(r.contrasena, 10);
    return transaccion(async(c) => {
        const { rows: [persona] } = await c.query(
            `INSERT INTO persona (cedula, nombres, apellidos, telefono, estado)
             VALUES ($1, $2, $3, $4, $5) RETURNING id_persona`,
            [r.cedula, r.nombres, r.apellidos, r.telefono, r.estado ?? true]);
        const { rows: [usuario] } = await c.query(
            `INSERT INTO usuario (id_persona, correo_electronico, contrasena, rol_usuario)
             VALUES ($1, $2, $3, 'Recepcionista') RETURNING id_usuario`,
            [persona.id_persona, r.correo_electronico, clave]);
        const { rows: [nueva] } = await c.query(
            'INSERT INTO recepcionista (id_usuario) VALUES ($1) RETURNING id_recepcionista', [usuario.id_usuario]);
        return nueva.id_recepcionista;
    });
};

const actualizar = (id, r) => transaccion(async(c) => {
    const { rows: [usuario] } = await c.query(
        `UPDATE usuario SET correo_electronico = $1
          WHERE id_usuario = (SELECT id_usuario FROM recepcionista WHERE id_recepcionista = $2)
          RETURNING id_persona`, [r.correo_electronico, id]);
    if (!usuario) return false;
    await c.query(
        `UPDATE persona SET nombres = $1, apellidos = $2, telefono = $3, estado = COALESCE($4, estado)
          WHERE id_persona = $5`, [r.nombres, r.apellidos, r.telefono, r.estado, usuario.id_persona]);
    return true;
});

const desactivar = async(id) => (await pool.query(`
    UPDATE persona SET estado = false
     WHERE id_persona = (SELECT u.id_persona FROM recepcionista r JOIN usuario u ON u.id_usuario = r.id_usuario
                          WHERE r.id_recepcionista = $1)`, [id])).rowCount > 0;

module.exports = { listar, perfil, crear, actualizar, desactivar };
