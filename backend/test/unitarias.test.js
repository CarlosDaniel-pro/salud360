const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buscarRegla, politica } = require('../seguridad/permisos');
const { crearLimitador } = require('../seguridad/intentos');
const { claveSegura, validarConfiguracion } = require('../seguridad/configuracion');

test('PU-01 toda ruta privada de index.js tiene política de acceso', () => {
    const codigo = fs.readFileSync(path.join(__dirname, '../index.js'), 'utf8');
    const rutas = [...codigo.matchAll(/app\.(get|post|put|patch|delete)\('\/api([^']+)'/g)]
        .map((m) => [m[1].toUpperCase(), m[2]])
        .filter(([, r]) => !['/auth/login', '/salud'].includes(r));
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
