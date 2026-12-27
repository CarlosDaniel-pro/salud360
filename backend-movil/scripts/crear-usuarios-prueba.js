require('dotenv').config();

const pool =
    require('../src/config/connection');

const {
    cifrarContrasena
} = require('../src/utils/password.util');

async function obtenerOCrearPersona(
    cliente,
    datos
) {
    const existente = await cliente.query(
        `
        SELECT id_persona
        FROM public.persona
        WHERE cedula = $1
        LIMIT 1;
        `, [datos.cedula]
    );

    if (existente.rows.length > 0) {
        const idPersona =
            existente.rows[0].id_persona;

        await cliente.query(
            `
            UPDATE public.persona
            SET nombres = $1,
                apellidos = $2,
                telefono = $3,
                estado = true
            WHERE id_persona = $4;
            `, [
                datos.nombres,
                datos.apellidos,
                datos.telefono,
                idPersona
            ]
        );

        return idPersona;
    }

    const nueva = await cliente.query(
        `
        INSERT INTO public.persona
            (
                cedula,
                nombres,
                apellidos,
                telefono,
                estado
            )
        VALUES
            ($1, $2, $3, $4, true)
        RETURNING id_persona;
        `, [
            datos.cedula,
            datos.nombres,
            datos.apellidos,
            datos.telefono
        ]
    );

    return nueva.rows[0].id_persona;
}

async function obtenerOCrearUsuario(
    cliente,
    idPersona,
    correo,
    password
) {
    const hash =
        await cifrarContrasena(password);

    const existente = await cliente.query(
        `
        SELECT id_usuario
        FROM public.usuario
        WHERE LOWER(correo_electronico) =
              LOWER($1)
        LIMIT 1;
        `, [correo]
    );

    if (existente.rows.length > 0) {
        const idUsuario =
            existente.rows[0].id_usuario;

        await cliente.query(
            `
            UPDATE public.usuario
            SET id_persona = $1,
                contrasena = $2
            WHERE id_usuario = $3;
            `, [
                idPersona,
                hash,
                idUsuario
            ]
        );

        return idUsuario;
    }

    const nuevo = await cliente.query(
        `
        INSERT INTO public.usuario
            (
                id_persona,
                correo_electronico,
                contrasena
            )
        VALUES
            ($1, $2, $3)
        RETURNING id_usuario;
        `, [
            idPersona,
            correo,
            hash
        ]
    );

    return nuevo.rows[0].id_usuario;
}

async function crearMedico(cliente) {
    const idPersona =
        await obtenerOCrearPersona(
            cliente, {
                cedula: '0701000001',
                nombres: 'Carlos',
                apellidos: 'Celi',
                telefono: '0991000001'
            }
        );

    const idUsuario =
        await obtenerOCrearUsuario(
            cliente,
            idPersona,
            'medico1@salud360.com',
            'Medico123'
        );

    const existente = await cliente.query(
        `
        SELECT id_medico
        FROM public.medico
        WHERE id_usuario = $1
           OR id_persona = $2
        LIMIT 1;
        `, [
            idUsuario,
            idPersona
        ]
    );

    if (existente.rows.length === 0) {
        await cliente.query(
            `
            INSERT INTO public.medico
                (
                    id_usuario,
                    id_persona,
                    numero_licencia
                )
            VALUES
                ($1, $2, $3);
            `, [
                idUsuario,
                idPersona,
                'MED-PRUEBA-001'
            ]
        );
    }

    await cliente.query(
        `
        UPDATE public.usuario
        SET rol_usuario = 'Medico'
        WHERE id_usuario = $1;
        `, [idUsuario]
    );
}

async function crearRecepcionista(cliente) {
    const idPersona =
        await obtenerOCrearPersona(
            cliente, {
                cedula: '0701000011',
                nombres: 'Gabriela',
                apellidos: 'Romero Perez',
                telefono: '0991000011'
            }
        );

    const idUsuario =
        await obtenerOCrearUsuario(
            cliente,
            idPersona,
            'recepcion1@salud360.com',
            'Recepcion123'
        );

    const existente = await cliente.query(
        `
        SELECT id_recepcionista
        FROM public.recepcionista
        WHERE id_usuario = $1
        LIMIT 1;
        `, [idUsuario]
    );

    if (existente.rows.length === 0) {
        await cliente.query(
            `
            INSERT INTO public.recepcionista
                (id_usuario)
            VALUES
                ($1);
            `, [idUsuario]
        );
    }

    await cliente.query(
        `
        UPDATE public.usuario
        SET rol_usuario = 'Recepcionista'
        WHERE id_usuario = $1;
        `, [idUsuario]
    );
}

async function ejecutar() {
    const cliente = await pool.connect();

    try {
        await cliente.query('BEGIN');

        await crearMedico(cliente);
        await crearRecepcionista(cliente);

        await cliente.query('COMMIT');

        console.log(
            'Usuarios creados correctamente'
        );

        console.log(
            'MÉDICO: ' +
            'medico1@salud360.com / Medico123'
        );

        console.log(
            'RECEPCIONISTA: ' +
            'recepcion1@salud360.com / ' +
            'Recepcion123'
        );

    } catch (error) {
        await cliente.query('ROLLBACK');

        console.error(
            'Error:',
            error.message
        );

        process.exitCode = 1;

    } finally {
        cliente.release();
        await pool.end();
    }
}

ejecutar();