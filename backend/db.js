const { Pool, types } = require('pg');
require('dotenv').config({ quiet: true });

// Las fechas sin hora viajan como AAAA-MM-DD. Convertidas a Date cambiaban de
// día según la zona horaria del servidor.
types.setTypeParser(types.builtins.DATE, (valor) => valor);

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    max: Number(process.env.DB_POOL_MAX) || 20,
    connectionTimeoutMillis: 5000,
    // «Hoy» y la hora actual son los de la clínica, aunque el servidor esté en otro país.
    options: `-c timezone=${process.env.ZONA_HORARIA || 'America/Guayaquil'}`
});

// Sin este manejador, un corte de PostgreSQL termina el proceso de Node.
pool.on('error', (error) => {
    console.error('CONEXION_BD_PERDIDA', error.code || error.name);
});

// Ejecuta varias operaciones como una sola: si una falla, no se guarda ninguna.
async function transaccion(operaciones) {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const resultado = await operaciones(cliente);
        await cliente.query('COMMIT');
        return resultado;
    } catch (error) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        cliente.release();
    }
}

module.exports = pool;
module.exports.transaccion = transaccion;
