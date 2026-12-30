// Solo estos mensajes de negocio llegan al cliente. Cualquier otro texto
// (SQL, tablas, conexión) se sustituye y queda únicamente en el servidor.
const MENSAJES_PUBLICOS = [
    /^Conflicto de Agenda para este (médico|paciente)\.$/,
    /^La cita (ya está finalizada o cancelada y no se puede modificar|está fuera del horario de atención del médico)\.$/,
    /^La fecha de la cita no puede ser anterior a hoy\.$/,
    /^La hora de la cita ya pasó\.$/,
    /^La cita no corresponde a este médico y paciente, o está cancelada\.$/,
    /^El (médico|paciente) seleccionado está inactivo\.$/,
    /^El médico no atiende la especialidad seleccionada\.$/,
    /^El médico tiene citas pendientes\. Reprográmelas o cancélelas antes de darlo de baja\.$/,
    /^El paciente tiene citas pendientes\. Cancélelas antes de darlo de baja\.$/,
    /^Ya existe una especialidad con ese nombre\.$/,
    /^Escriba el nombre de la especialidad\.$/,
    /^La especialidad tiene médicos vinculados o citas pendientes\.$/,
    /^El horario tiene citas agendadas\. Reprográmelas antes de cambiarlo\.$/,
    /^(La estatura|El peso|La temperatura|La frecuencia cardíaca|La saturación de oxígeno) debe estar entre [\d.]+ y [\d.]+ (metros|kilogramos|grados|latidos por minuto|por ciento)\.$/,
    /^Conflicto de horario detectado en el día \d\. Los bloques no pueden superponerse\.$/,
    /^La cédula debe tener exactamente 10 dígitos numéricos\.$/,
    /^La fecha de nacimiento no puede ser mayor a la fecha actual\.$/,
    /^(Paciente|La recepcionista|El médico) no existe$/
];
const esPublico = (t) => MENSAJES_PUBLICOS.some((m) => m.test(t));

function protegerErrores(req, res, next) {
    const json = res.json.bind(res);
    const send = res.send.bind(res);
    res.json = (cuerpo) => {
        if (res.statusCode >= 400 && cuerpo && typeof cuerpo.error === 'string' && !res.locals.errorPropio) {
            if (esPublico(cuerpo.error)) {
                if (res.statusCode >= 500) res.status(400);
            } else if (res.statusCode >= 500) {
                return json({ error: 'Error interno del servidor' });
            } else if (res.statusCode === 400) {
                return json({ error: 'Los datos enviados no son válidos o ya están registrados.' });
            }
        }
        return json(cuerpo);
    };
    res.send = (cuerpo) => {
        if (res.statusCode >= 500 && !res.get('Content-Type')) {
            return json({ error: 'Error interno del servidor' });
        }
        return send(cuerpo);
    };
    next();
}

function errorFinal(error, req, res, next) {
    if (res.headersSent) return next(error);
    const estado = error.status >= 400 && error.status < 500 ? error.status : 500;
    if (estado === 500) console.error('ERROR', req.method, req.path, error.code || error.name);
    res.locals.errorPropio = true;
    res.status(estado).json({
        error: estado === 500 ? 'Error interno del servidor' : 'La solicitud no es válida.'
    });
}
module.exports = { protegerErrores, errorFinal };
