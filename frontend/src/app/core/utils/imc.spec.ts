import { calcularImc, clasificarImc } from './imc';

describe('IMC', () => {
  it('PW-01 clasifica en los límites de cada rango', () => {
    const texto = (v: number) => clasificarImc(v)?.texto;
    expect([18.49, 18.5, 24.99, 25, 29.99, 30].map(texto))
      .toEqual(['Bajo peso', 'Normal', 'Normal', 'Sobrepeso', 'Sobrepeso', 'Obesidad']);
    expect(clasificarImc(null)).toBeNull();
  });

  it('PW-02 calcula igual que la base y descarta datos imposibles', () => {
    expect(calcularImc('70', '1.70')).toBe(24.22);
    expect(calcularImc('70', '170')).toBeNull();
    expect(calcularImc('', '1.70')).toBeNull();
  });
});
