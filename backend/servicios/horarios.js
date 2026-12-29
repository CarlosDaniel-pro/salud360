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

const aMinutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Día de la semana de una fecha AAAA-MM-DD: 1 es lunes y 7 es domingo, igual que en la base.
function diaDeLaSemana(fecha) {
    return new Date(`${fecha}T00:00:00Z`).getUTCDay() || 7;
}

// Divide los bloques de atención en cupos y quita los que chocan con citas ya agendadas.
// `desde` (HH:MM) descarta las horas que ya pasaron cuando la fecha es hoy.
function cuposLibres(bloques, ocupadas, { duracion = 30, desde = '00:00' } = {}) {
    const cupos = [];
    for (const bloque of bloques) {
        const fin = aMinutos(bloque.hora_fin);
        for (let m = aMinutos(bloque.hora_inicio); m + duracion <= fin; m += duracion) {
            const [hora_inicio, hora_fin] = [aHora(m), aHora(m + duracion)];
            const choca = ocupadas.some((c) =>
                m < aMinutos(c.hora_fin) && m + duracion > aMinutos(c.hora_inicio));
            if (!choca && hora_inicio >= desde) cupos.push({ hora_inicio, hora_fin });
        }
    }
    return cupos;
}

module.exports = { diaConChoque, diaDeLaSemana, cuposLibres };
