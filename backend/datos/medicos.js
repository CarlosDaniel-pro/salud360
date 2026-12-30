const bcrypt = require('bcryptjs');
const pool = require('../db');
const { transaccion } = require('../db');

const listar = async() => (await pool.query(`
    SELECT m.id_medico, m.id_usuario, m.numero_licencia, p.cedula, p.nombres, p.apellidos, p.telefono, p.estado,
           u.correo_electronico, EXISTS (SELECT 1 FROM mfa_usuario f WHERE f.id_usuario = u.id_usuario AND f.activo) AS mfa,
           string_agg(e.nombre, ', ' ORDER BY e.nombre) AS especialidades,
           string_agg(e.id_especialidad::text, ',' ORDER BY e.nombre) AS id_especialidades
      FROM medico m
      JOIN persona p ON p.id_persona = m.id_persona
      JOIN usuario u ON u.id_usuario = m.id_usuario
      LEFT JOIN medico_especialidad me ON me.id_medico = m.id_medico
      LEFT JOIN especialidad e ON e.id_especialidad = me.id_especialidad
     GROUP BY m.id_medico, p.id_persona, u.id_usuario
     ORDER BY p.apellidos, p.nombres`)).rows;

const porEspecialidad = async(idEspecialidad) => (await pool.query(`
    SELECT m.id_medico, p.nombres, p.apellidos
      FROM medico m
      JOIN persona p ON p.id_persona = m.id_persona
      JOIN medico_especialidad me ON me.id_medico = m.id_medico
     WHERE me.id_especialidad = $1 AND p.estado
     ORDER BY p.apellidos, p.nombres`, [idEspecialidad])).rows;

// Lo que cualquier persona puede ver sin iniciar sesión: sin cédula, teléfono, correo ni licencia.
const publicos = async() => (await pool.query(`
    SELECT m.id_medico, p.nombres, p.apellidos,
           COALESCE(string_agg(e.nombre, ', ' ORDER BY e.nombre), 'Sin especialidad') AS especialidades
      FROM medico m
      JOIN persona p ON p.id_persona = m.id_persona
      LEFT JOIN medico_especialidad me ON me.id_medico = m.id_medico
      LEFT JOIN especialidad e ON e.id_especialidad = me.id_especialidad AND e.estado
     WHERE p.estado
     GROUP BY m.id_medico, p.id_persona
     ORDER BY p.apellidos, p.nombres`)).rows;

const perfil = async(idUsuario) => (await pool.query(`
    SELECT m.id_medico, p.nombres, p.apellidos, u.correo_electronico
      FROM medico m
      JOIN persona p ON p.id_persona = m.id_persona
      JOIN usuario u ON u.id_usuario = m.id_usuario
     WHERE u.id_usuario = $1`, [idUsuario])).rows[0];

async function guardarEspecialidades(c, idMedico, especialidades) {
    if (!especialidades || especialidades.length === 0) return;
    await c.query('DELETE FROM medico_especialidad WHERE id_medico = $1', [idMedico]);
    for (const id of new Set(especialidades.map(Number))) {
        await c.query('INSERT INTO medico_especialidad (id_medico, id_especialidad) VALUES ($1, $2)', [idMedico, id]);
    }
}

const crear = async(m) => {
    const clave = await bcrypt.hash(m.contrasena, 10);
    return transaccion(async(c) => {
        const { rows: [persona] } = await c.query(
            `INSERT INTO persona (cedula, nombres, apellidos, telefono, estado)
             VALUES ($1, $2, $3, $4, $5) RETURNING id_persona`,
            [m.cedula, m.nombres, m.apellidos, m.telefono, m.estado ?? true]);
        const { rows: [usuario] } = await c.query(
            `INSERT INTO usuario (id_persona, correo_electronico, contrasena, rol_usuario)
             VALUES ($1, $2, $3, 'Medico') RETURNING id_usuario`,
            [persona.id_persona, m.correo_electronico, clave]);
        const { rows: [medico] } = await c.query(
            'INSERT INTO medico (id_persona, id_usuario, numero_licencia) VALUES ($1, $2, $3) RETURNING id_medico',
            [persona.id_persona, usuario.id_usuario, m.numero_licencia]);
        await guardarEspecialidades(c, medico.id_medico, m.especialidades);
        return medico.id_medico;
    });
};

const actualizar = (id, m) => transaccion(async(c) => {
    const { rows: [medico] } = await c.query(
        'UPDATE medico SET numero_licencia = $1 WHERE id_medico = $2 RETURNING id_persona, id_usuario',
        [m.numero_licencia, id]);
    if (!medico) return false;
    await c.query(
        `UPDATE persona SET nombres = $1, apellidos = $2, telefono = $3, estado = COALESCE($4, estado)
          WHERE id_persona = $5`,
        [m.nombres, m.apellidos, m.telefono, m.estado, medico.id_persona]);
    await c.query('UPDATE usuario SET correo_electronico = $1 WHERE id_usuario = $2',
        [m.correo_electronico, medico.id_usuario]);
    await guardarEspecialidades(c, id, m.especialidades);
    return true;
});

const desactivar = async(id) => (await pool.query(
    `UPDATE persona SET estado = false
      WHERE id_persona = (SELECT id_persona FROM medico WHERE id_medico = $1)`, [id])).rowCount > 0;

const horarios = async(id) => (await pool.query(`
    SELECT dia_semana, hora_inicio, hora_fin, duracion
      FROM horario_medico WHERE id_medico = $1 ORDER BY dia_semana, hora_inicio`, [id])).rows;

const guardarHorarios = (id, bloques) => transaccion(async(c) => {
    await c.query('DELETE FROM horario_medico WHERE id_medico = $1', [id]);
    for (const b of bloques) {
        await c.query(
            'INSERT INTO horario_medico (id_medico, dia_semana, hora_inicio, hora_fin) VALUES ($1, $2, $3, $4)',
            [id, b.dia_semana, b.hora_inicio, b.hora_fin]);
    }
});

module.exports = { listar, publicos, porEspecialidad, perfil, crear, actualizar, desactivar, horarios, guardarHorarios };
