const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buscarRegla, politica } = require('../seguridad/permisos');
const { crearLimitador } = require('../seguridad/intentos');
const { diaConChoque, diaDeLaSemana, cuposLibres } = require('../servicios/horarios');
const { claveSegura, validarConfiguracion, conexion } = require('../seguridad/configuracion');

test('PU-01 toda ruta privada tiene política de acceso', () => {
    const carpeta = path.join(__dirname, '../rutas');
    const rutas = fs.readdirSync(carpeta)
        .filter((archivo) => !['acceso.js', 'manejar.js'].includes(archivo))
        .flatMap((archivo) => [...fs.readFileSync(path.join(carpeta, archivo), 'utf8')
            .matchAll(/rutas\.(get|post|put|patch|delete)\('([^']+)'/g)])
        .map((m) => [m[1].toUpperCase(), m[2]]);
    assert.ok(rutas.length >= 39);
    for (const [metodo, ruta] of rutas) {
        assert.ok(buscarRegla(metodo, ruta.replace(/:\w+/g, '1')), `${metodo} ${ruta} sin política`);
    }
    assert.equal(politica.length, rutas.length);
});
test('PU-02 una ruta desconocida no tiene permiso', () => {
    assert.equal(buscarRegla('GET', '/no-existe'), null);
    assert.equal(buscarRegla('DELETE', '/pacientes/1'), null);
});
test('PU-03 el límite bloquea al quinto fallo y vence', () => {
    let reloj = 0;
    const l = crearLimitador({ maximo: 5, bloqueoMs: 1000, ahora: () => reloj });
    for (let i = 0; i < 4; i++) l.contar('a');
    assert.equal(l.segundosBloqueado('a'), 0);
    l.contar('a');
    assert.equal(l.segundosBloqueado('a'), 1);
    assert.equal(l.segundosBloqueado('b'), 0);
    reloj = 1001;
    assert.equal(l.segundosBloqueado('a'), 0);
});
test('PU-04 política de contraseñas en sus límites', () => {
    assert.equal(claveSegura('abc1234'), false);
    assert.equal(claveSegura('abcd1234'), true);
    assert.equal(claveSegura('abcdefgh'), false);
    assert.equal(claveSegura('12345678'), false);
    assert.equal(claveSegura('a1'.repeat(37)), false);
    assert.equal(claveSegura(undefined), false);
});
test('PU-05 no arranca sin claves o con JWT_SECRET corto', () => {
    const base = { DB_USER: 'u', DB_PASSWORD: 'p', DB_HOST: 'h', DB_NAME: 'n' };
    assert.throws(() => validarConfiguracion({}), /Faltan variables/);
    assert.throws(() => validarConfiguracion({ ...base, JWT_SECRET: 'corto' }), /32 caracteres/);
    assert.doesNotThrow(() => validarConfiguracion({ ...base, JWT_SECRET: 'x'.repeat(32) }));
});
test('PU-08 acepta DATABASE_URL y verifica el certificado salvo que se indique lo contrario', () => {
    const env = { DATABASE_URL: 'postgresql://h/n', JWT_SECRET: 'x'.repeat(32) };
    assert.doesNotThrow(() => validarConfiguracion(env));
    assert.deepEqual(conexion(env), { connectionString: env.DATABASE_URL, ssl: false });
    assert.equal(conexion({ ...env, DB_SSL: 'true' }).ssl.rejectUnauthorized, true);
    assert.equal(conexion({ ...env, DB_SSL: 'true', DB_SSL_VERIFICAR: 'false' }).ssl.rejectUnauthorized, false);
});
test('PU-06 detecta bloques de horario superpuestos solo en el mismo día', () => {
    const b = (dia_semana, hora_inicio, hora_fin) => ({ dia_semana, hora_inicio, hora_fin });
    assert.equal(diaConChoque([b(1, '08:00', '12:00'), b(1, '11:00', '13:00')]), 1);
    assert.equal(diaConChoque([b(1, '08:00', '12:00'), b(1, '12:00', '13:00')]), null);
    assert.equal(diaConChoque([b(1, '08:00', '12:00'), b(2, '08:00', '12:00')]), null);
});
test('PU-07 los cupos respetan el horario, las citas y la hora actual', () => {
    const bloque = [{ hora_inicio: '08:00:00', hora_fin: '10:15:00' }];
    const horas = (ocupadas, opciones) => cuposLibres(bloque, ocupadas, opciones).map((c) => c.hora_inicio);
    assert.deepEqual(horas([]), ['08:00', '08:30', '09:00', '09:30']);
    assert.deepEqual(horas([{ hora_inicio: '08:45:00', hora_fin: '09:00:00' }]), ['08:00', '09:00', '09:30']);
    assert.deepEqual(horas([], { desde: '08:31' }), ['09:00', '09:30']);
    assert.equal(diaDeLaSemana('2027-01-04'), 1);
    assert.equal(diaDeLaSemana('2027-01-03'), 7);
});
