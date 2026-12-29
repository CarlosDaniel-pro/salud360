const pool = require('../db');
const { transaccion } = require('../db');

const CAMPOS = `
    SELECT p.id_paciente, per.id_persona, per.cedula, per.nombres, per.apellidos,
           per.telefono, per.estado, p.sexo, p.fecha_nacimiento, p.direccion
      FROM paciente p
      JOIN persona per ON per.id_persona = p.id_persona`;

const listar = async() => (await pool.query(`${CAMPOS} ORDER BY per.apellidos, per.nombres`)).rows;
const porId = async(id) => (await pool.query(`${CAMPOS} WHERE p.id_paciente = $1`, [id])).rows[0];
const porCedula = async(cedula) => (await pool.query(`${CAMPOS} WHERE per.cedula = $1`, [cedula])).rows[0];

const crear = (p) => transaccion(async(c) => {
    const { rows: [persona] } = await c.query(
        `INSERT INTO persona (cedula, nombres, apellidos, telefono, estado)
         VALUES ($1, $2, $3, $4, true) RETURNING id_persona`,
        [p.cedula, p.nombres, p.apellidos, p.telefono]);
    const { rows: [paciente] } = await c.query(
        `INSERT INTO paciente (id_persona, fecha_nacimiento, sexo, direccion)
         VALUES ($1, $2, $3, $4) RETURNING id_paciente`,
        [persona.id_persona, p.fecha_nacimiento, p.sexo, p.direccion]);
    return paciente.id_paciente;
});

// Devuelve false si el paciente no existe.
const actualizar = (id, p) => transaccion(async(c) => {
    const { rows: [paciente] } = await c.query(
        `UPDATE paciente SET direccion = $1, fecha_nacimiento = $2, sexo = $3
          WHERE id_paciente = $4 RETURNING id_persona`,
        [p.direccion, p.fecha_nacimiento, p.sexo, id]);
    if (!paciente) return false;
    await c.query(
        'UPDATE persona SET cedula = $1, nombres = $2, apellidos = $3, telefono = $4 WHERE id_persona = $5',
        [p.cedula, p.nombres, p.apellidos, p.telefono, paciente.id_persona]);
    return true;
});

const desactivar = async(id) => (await pool.query(
    `UPDATE persona SET estado = false
      WHERE id_persona = (SELECT id_persona FROM paciente WHERE id_paciente = $1)`, [id])).rowCount > 0;

module.exports = { listar, porId, porCedula, crear, actualizar, desactivar };
