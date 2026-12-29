// Prepara la base de datos: ejecuta en orden los scripts de db/ que falten.
// Se puede repetir: cada script aplicado queda anotado en la tabla migracion.
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { conexion } = require('./seguridad/configuracion');

const CARPETA = path.join(__dirname, '..', 'db');
const ESQUEMA = '01_esquema.sql';
const DATOS = '03_datos_prueba.sql';

// Convierte COPY ... FROM stdin, que solo entiende psql, en filas para insertar.
function separarCopy(sql) {
    const filas = [];
    const texto = sql.replace(/^COPY (\S+) \(([^)]+)\) FROM stdin;\r?\n([\s\S]*?)^\\\.\r?$/gm, (_, tabla, columnas, datos) => {
        for (const linea of datos.split(/\r?\n/).filter(Boolean)) {
            filas.push({ tabla, columnas, valores: linea.split('\t').map((v) => (v === '\\N' ? null : v)) });
        }
        return `-- COPY ${tabla}`;
    });
    return { texto, filas };
}

// La transacción la controla este programa: si un script falla, no queda a medias.
const sinTransaccion = (sql) => sql.replace(/^(BEGIN|COMMIT);\s*$/gm, '');

async function aplicar(cliente, archivo) {
    const { texto, filas } = separarCopy(sinTransaccion(fs.readFileSync(path.join(CARPETA, archivo), 'utf8')));
    await cliente.query('BEGIN');
    try {
        const corte = texto.search(/^-- COPY /m);
        await cliente.query(corte < 0 ? texto : texto.slice(0, corte));
        for (const { tabla, columnas, valores } of filas) {
            const marcas = valores.map((_, i) => `$${i + 1}`).join(', ');
            await cliente.query(`INSERT INTO ${tabla} (${columnas}) VALUES (${marcas})`, valores);
        }
        if (corte >= 0) await cliente.query(texto.slice(corte));
        await cliente.query('INSERT INTO public.migracion (archivo) VALUES ($1)', [archivo]);
        await cliente.query('COMMIT');
        console.log(`Aplicado: ${archivo}`);
    } catch (error) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw new Error(`${archivo}: ${error.message}`);
    }
}

async function migrar(opciones = conexion(), conDatos = process.env.DATOS_PRUEBA === 'true') {
    const cliente = new Client({ ...opciones, connectionTimeoutMillis: 15000 });
    await cliente.connect();
    try {
        // Dos servidores que arrancan a la vez esperan su turno.
        await cliente.query('SELECT pg_advisory_lock(360360)');
        const existe = async(tabla) =>
            (await cliente.query('SELECT to_regclass($1) IS NOT NULL AS si', [`public.${tabla}`])).rows[0].si;
        const baseExistente = await existe('persona');
        await cliente.query(`CREATE TABLE IF NOT EXISTS public.migracion (
            archivo varchar(100) PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())`);
        const hechas = new Set((await cliente.query('SELECT archivo FROM public.migracion')).rows.map((f) => f.archivo));

        for (const archivo of fs.readdirSync(CARPETA).filter((a) => /^\d+_.*\.sql$/.test(a)).sort()) {
            if (hechas.has(archivo)) continue;
            // Una base con datos conserva su esquema y nunca recibe datos ficticios.
            if (baseExistente && [ESQUEMA, DATOS].includes(archivo)) continue;
            if (archivo === DATOS && !conDatos) continue;
            await aplicar(cliente, archivo);
        }
        console.log('Base de datos al día.');
    } finally {
        await cliente.end();
    }
}

if (require.main === module) {
    migrar().catch((error) => {
        console.error('MIGRACION_FALLIDA', error.message);
        process.exit(1);
    });
}
module.exports = { migrar };
