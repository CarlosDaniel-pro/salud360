const { Pool } = require('pg');
require('dotenv').config({ quiet: true });

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    max: Number(process.env.DB_POOL_MAX) || 20,
    connectionTimeoutMillis: 5000
});

// Sin este manejador, un corte de PostgreSQL termina el proceso de Node.
pool.on('error', (error) => {
    console.error('CONEXION_BD_PERDIDA', error.code || error.name);
});

module.exports = pool;
