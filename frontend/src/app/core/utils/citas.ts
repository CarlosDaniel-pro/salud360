/** Hora libre de un médico, tal como la entrega la API. */
export interface Cupo {
  hora_inicio: string;
  hora_fin: string;
}

/** Fecha local en formato AAAA-MM-DD. toISOString usa UTC y de noche daría el día siguiente. */
export function fechaLocal(fecha: Date = new Date()): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}
