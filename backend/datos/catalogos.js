const pool = require('../db');

const especialidades = async() => (await pool.query('SELECT * FROM especialidad ORDER BY nombre')).rows;
const especialidadesPublicas = async() => (await pool.query(
    'SELECT id_especialidad, nombre, descripcion FROM especialidad WHERE estado ORDER BY nombre')).rows;
const crearEspecialidad = async({ nombre, descripcion, estado = true }) => (await pool.query(
    'INSERT INTO especialidad (nombre, descripcion, estado) VALUES ($1, $2, $3) RETURNING *',
    [nombre, descripcion, estado])).rows[0];
const actualizarEspecialidad = async(id, { nombre, descripcion, estado }) => (await pool.query(
    `UPDATE especialidad SET nombre = $1, descripcion = $2, estado = COALESCE($3, estado)
      WHERE id_especialidad = $4 RETURNING *`,
    [nombre, descripcion, estado, id])).rows[0];
const desactivarEspecialidad = async(id) => (await pool.query(
    'UPDATE especialidad SET estado = false WHERE id_especialidad = $1', [id])).rowCount > 0;
const diagnosticos = async() => (await pool.query('SELECT * FROM diagnostico ORDER BY codigo')).rows;

module.exports = {
    especialidades, especialidadesPublicas, crearEspecialidad, actualizarEspecialidad, desactivarEspecialidad, diagnosticos
};
