export interface EstadoImc {
  imc: number;
  texto: string;
  /** Color de Bootstrap que acompaña al texto. */
  color: 'success' | 'warning' | 'danger';
}

/** Rangos de la OMS para adultos. En menores de 20 años se requieren tablas por edad y sexo. */
export function clasificarImc(imc: number | string | null | undefined): EstadoImc | null {
  const valor = Number(imc);
  if (!Number.isFinite(valor) || valor <= 0) return null;
  const estado = (texto: string, color: EstadoImc['color']): EstadoImc => ({ imc: valor, texto, color });
  if (valor < 18.5) return estado('Bajo peso', 'warning');
  if (valor < 25) return estado('Normal', 'success');
  if (valor < 30) return estado('Sobrepeso', 'warning');
  return estado('Obesidad', 'danger');
}

/** IMC con dos decimales a partir de lo escrito en el formulario, o null si aún no es válido. */
export function calcularImc(peso: number | string, estatura: number | string): number | null {
  const [p, e] = [Number(peso), Number(estatura)];
  if (!(p >= 0.5 && p <= 400) || !(e >= 0.3 && e <= 2.5)) return null;
  return Math.round((p / (e * e)) * 100) / 100;
}
