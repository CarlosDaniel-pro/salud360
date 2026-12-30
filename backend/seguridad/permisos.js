// Política de acceso de la API. Una ruta que no aparece aquí queda denegada.
const A = 'Admin';
const M = 'Medico';
const R = 'Recepcionista';
// Toda operación que cambia datos es crítica y exige el segundo factor (RFC-01).
// Una ruta nueva también lo exige, salvo que se marque aquí de forma expresa.
const SIN_MFA = 'sin segundo factor';

const politica = [
    ['GET', '/pacientes', [M, R]],
    ['POST', '/pacientes', [R]],
    ['GET', '/pacientes/cedula/:cedula', [M, R]],
    ['GET', '/pacientes/:id', [M, R]],
    ['PUT', '/pacientes/:id', [R]],
    ['PATCH', '/pacientes/:id/desactivar', [R]],

    ['GET', '/especialidades', [A, M, R]],
    ['POST', '/especialidades', [A]],
    ['PUT', '/especialidades/:id', [A]],
    ['PATCH', '/especialidades/:id/desactivar', [A]],

    ['GET', '/diagnosticos', [M]],

    ['GET', '/medicos', [A, M, R]],
    ['POST', '/medicos', [A]],
    ['GET', '/medicos/especialidad/:id', [A, M, R]],
    ['PUT', '/medicos/:id', [A]],
    ['PATCH', '/medicos/:id/desactivar', [A]],
    ['GET', '/medicos/:id/horarios', [A, M, R]],
    ['GET', '/medicos/:id/cupos', [M, R]],
    ['POST', '/medicos/:id/horarios', [A]],

    ['GET', '/medico/perfil/:idPropio', [M]],
    ['GET', '/medico/citas/:idPropio', [M]],
    ['GET', '/medico/citas', [R]],
    ['GET', '/recepcionista/perfil/:idPropio', [R]],

    ['GET', '/citas', [R]],
    ['GET', '/citas/hoy', [R]],
    ['POST', '/citas', [M, R]],
    ['PUT', '/citas/:id', [R]],
    ['PATCH', '/citas/:idCitaPropia/atender', [M]],
    ['PATCH', '/citas/:idCitaPropia/cancelar', [M, R]],

    ['GET', '/historiales', [M]],
    ['POST', '/historial', [M]],
    ['PUT', '/historial/:idHistorialPropio', [M]],
    ['DELETE', '/historial/:idHistorialPropio', [M]],

    ['GET', '/recepcionistas', [A]],
    ['POST', '/recepcionistas', [A]],
    ['PUT', '/recepcionistas/:id', [A]],
    ['PATCH', '/recepcionistas/:id/desactivar', [A]],

    ['GET', '/dashboard/estadisticas', [A]],
    ['GET', '/dashboard/actividad-reciente', [A]],
    ['GET', '/auditoria', [A]],
    ['GET', '/reportes/indicadores', [A]],

    ['GET', '/notificaciones', [M, R]],
    ['PATCH', '/notificaciones/leidas', [M, R], SIN_MFA],

    ['POST', '/mfa/activar', [A, M, R], SIN_MFA],
    ['POST', '/mfa/verificar', [A, M, R], SIN_MFA],
    ['DELETE', '/usuarios/:id/mfa', [A]]
];

const reglas = politica.map(([metodo, ruta, roles, excepcion]) => {
    const nombres = [];
    const patron = ruta.replace(/:(\w+)/g, (_, nombre) => {
        nombres.push(nombre);
        return '([^/]+)';
    });
    return { metodo, ruta, roles, mfa: metodo !== 'GET' && excepcion !== SIN_MFA, nombres, expresion: new RegExp(`^${patron}/?$`, 'i') };
});

function buscarRegla(metodo, ruta) {
    const real = metodo === 'HEAD' ? 'GET' : metodo;
    // Primero las rutas fijas: /citas/hoy no debe leerse como /citas/:id
    const candidatas = reglas
        .filter((r) => r.metodo === real)
        .sort((x, y) => x.nombres.length - y.nombres.length);
    for (const regla of candidatas) {
        const coincide = regla.expresion.exec(ruta);
        if (coincide) {
            const parametros = {};
            regla.nombres.forEach((n, i) => { parametros[n] = coincide[i + 1]; });
            return { ...regla, parametros };
        }
    }
    return null;
}

module.exports = { politica, buscarRegla };
