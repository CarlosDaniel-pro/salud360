const pool = require('../db');
const { transaccion } = require('../db');

// Cada médico ve los historiales de sus pacientes: los que ha atendido o tienen cita con él.
const listarDelMedico = async(idMedico) => (await pool.query(`
    SELECT h.id_historial AS id, h.id_paciente, h.id_medico, h.id_especialidad, h.id_cita,
           p.cedula,
           p.nombres || ' ' || p.apellidos AS paciente,
           m.nombres || ' ' || m.apellidos AS medico,
           e.nombre AS especialidad,
           h.tipo_sangre, h.imc, h.estatura, h.peso, h.presion_arterial, h.frec_cardiaca,
           h.temperatura, h.saturacion, h.motivo, h.antecedentes, h.observaciones, h.plan_tratamiento,
           COALESCE(ARRAY_AGG(d.codigo ORDER BY d.codigo) FILTER (WHERE d.codigo IS NOT NULL),
                    ARRAY[]::varchar[]) AS diagnosticos,
           COALESCE(ARRAY_AGG(d.id_diagnostico ORDER BY d.codigo) FILTER (WHERE d.id_diagnostico IS NOT NULL),
                    ARRAY[]::integer[]) AS diagnosticos_ids
      FROM historial_medico h
      JOIN paciente pac ON pac.id_paciente = h.id_paciente
      JOIN persona p ON p.id_persona = pac.id_persona
      JOIN medico med ON med.id_medico = h.id_medico
      JOIN persona m ON m.id_persona = med.id_persona
      LEFT JOIN especialidad e ON e.id_especialidad = h.id_especialidad
      LEFT JOIN historial_diagnostico hd ON hd.id_historial = h.id_historial
      LEFT JOIN diagnostico d ON d.id_diagnostico = hd.id_diagnostico
     WHERE h.estado
       AND h.id_paciente IN (SELECT id_paciente FROM cita_medica WHERE id_medico = $1
                             UNION SELECT id_paciente FROM historial_medico WHERE id_medico = $1)
     GROUP BY h.id_historial, p.id_persona, m.id_persona, e.id_especialidad
     ORDER BY h.id_historial DESC`, [idMedico])).rows;

// Un campo vacío del formulario se guarda como nulo.
const valores = (h) => [
    h.id_paciente, h.id_medico, h.id_especialidad, h.estatura, h.peso, h.tipo_sangre, h.presion_arterial,
    h.frec_cardiaca, h.temperatura, h.saturacion, h.motivo, h.antecedentes, h.observaciones, h.plan_tratamiento
].map((v) => (v === '' ? null : v));

async function guardarDiagnosticos(c, idHistorial, diagnosticos) {
    await c.query('DELETE FROM historial_diagnostico WHERE id_historial = $1', [idHistorial]);
    for (const id of new Set((diagnosticos || []).map(Number))) {
        await c.query('INSERT INTO historial_diagnostico (id_historial, id_diagnostico) VALUES ($1, $2)', [idHistorial, id]);
    }
}

// Guarda el historial, sus diagnósticos y el cierre de la cita, todo o nada.
const crear = (h) => transaccion(async(c) => {
    const { rows: [nuevo] } = await c.query(`
        INSERT INTO historial_medico (
            id_paciente, id_medico, id_especialidad, estatura, peso, tipo_sangre, presion_arterial,
            frec_cardiaca, temperatura, saturacion, motivo, antecedentes, observaciones, plan_tratamiento, id_cita)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING id_historial, imc`, [...valores(h), h.id_cita || null]);
    await guardarDiagnosticos(c, nuevo.id_historial, h.diagnosticos);
    if (h.id_cita) await c.query("UPDATE cita_medica SET estado = 'Finalizada' WHERE id_cita = $1", [h.id_cita]);
    return nuevo;
});

const actualizar = (id, h) => transaccion(async(c) => {
    const { rowCount } = await c.query(`
        UPDATE historial_medico SET
            id_paciente = $1, id_medico = $2, id_especialidad = $3, estatura = $4, peso = $5, tipo_sangre = $6,
            presion_arterial = $7, frec_cardiaca = $8, temperatura = $9, saturacion = $10, motivo = $11,
            antecedentes = $12, observaciones = $13, plan_tratamiento = $14
         WHERE id_historial = $15 AND estado`, [...valores(h), id]);
    if (rowCount === 0) return false;
    await guardarDiagnosticos(c, id, h.diagnosticos);
    return true;
});

// Baja lógica: deja de mostrarse, pero se conserva (RF_10).
const darDeBaja = async(id) => (await pool.query(
    'UPDATE historial_medico SET estado = false WHERE id_historial = $1 AND estado', [id])).rowCount > 0;

module.exports = { listarDelMedico, crear, actualizar, darDeBaja };
