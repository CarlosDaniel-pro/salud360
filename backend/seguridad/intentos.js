// Limita intentos de inicio de sesión. Se guarda en memoria: al reiniciar el
// servidor el contador vuelve a cero (riesgo residual documentado).
function crearLimitador({ maximo, bloqueoMs, maximoClaves = 10000, ahora = Date.now }) {
    const registro = new Map();

    function vigente(clave) {
        const r = registro.get(clave);
        if (r && ahora() >= r.vence) {
            registro.delete(clave);
            return null;
        }
        return r || null;
    }
    return {
        segundosBloqueado(clave) {
            const r = vigente(clave);
            return r && r.fallos >= maximo ? Math.ceil((r.vence - ahora()) / 1000) : 0;
        },
        // Se cuenta antes de comprobar la clave para que varias peticiones
        // simultáneas no superen el límite.
        contar(clave) {
            const r = vigente(clave) || { fallos: 0 };
            r.fallos += 1;
            r.vence = ahora() + bloqueoMs;
            registro.delete(clave);
            registro.set(clave, r);
            if (registro.size > maximoClaves) registro.delete(registro.keys().next().value);
        },
        limpiar(clave) { registro.delete(clave); }
    };
}
module.exports = { crearLimitador };
