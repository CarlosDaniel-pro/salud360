// Reglas de horarios sin acceso a la base, para poder probarlas por separado.

// Devuelve el día en que dos bloques se superponen, o null si no hay choque.
function diaConChoque(bloques) {
    for (let i = 0; i < bloques.length; i++) {
        for (let j = i + 1; j < bloques.length; j++) {
            const [a, b] = [bloques[i], bloques[j]];
            if (Number(a.dia_semana) === Number(b.dia_semana) &&
                a.hora_inicio < b.hora_fin && a.hora_fin > b.hora_inicio) return a.dia_semana;
        }
    }
    return null;
}

module.exports = { diaConChoque };
