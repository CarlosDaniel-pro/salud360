require('dotenv').config();

const pool =
    require('../src/config/connection');

const {
    cifrarContrasena,
    esHashBcrypt
} = require('../src/utils/password.util');

async function ejecutar() {
    const cliente = await pool.connect();

    let cifradas = 0;
    let omitidas = 0;

    try {
        await cliente.query('BEGIN');

        const resultado = await cliente.query(`
            SELECT
                id_usuario,
                contrasena
            FROM public.usuario
            ORDER BY id_usuario
            FOR UPDATE;
        `);

        for (const usuario of resultado.rows) {
            if (esHashBcrypt(usuario.contrasena)) {
                omitidas += 1;
                continue;
            }

            if (
                typeof usuario.contrasena !== 'string' ||
                usuario.contrasena.length === 0
            ) {
                throw new Error(
                    `El usuario ${usuario.id_usuario} ` +
                    'tiene una contraseña vacía'
                );
            }

            const hash = await cifrarContrasena(
                usuario.contrasena
            );

            await cliente.query(
                `
                UPDATE public.usuario
                SET contrasena = $1
                WHERE id_usuario = $2;
                `, [
                    hash,
                    usuario.id_usuario
                ]
            );

            cifradas += 1;
        }

        await cliente.query('COMMIT');

        console.log(
            `Contraseñas cifradas: ${cifradas}`
        );

        console.log(
            `Contraseñas ya cifradas: ${omitidas}`
        );

    } catch (error) {
        await cliente.query('ROLLBACK');

        console.error(
            'No se pudo completar el cifrado:',
            error.message
        );

        process.exitCode = 1;

    } finally {
        cliente.release();
        await pool.end();
    }
}

ejecutar();