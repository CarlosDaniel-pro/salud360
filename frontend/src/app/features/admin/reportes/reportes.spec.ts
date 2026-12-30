import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReportesComponent } from './reportes';

describe('Reporte de indicadores', () => {
  const conteo = { total: 5, agendadas: 1, finalizadas: 3, canceladas: 1, sin_cerrar: 1, atencion_pct: 75, cancelacion_pct: 25 };

  it('PW-07 muestra las tasas y exporta un CSV que no ejecuta fórmulas', () => {
    TestBed.configureTestingModule({
      imports: [ReportesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const f = TestBed.createComponent(ReportesComponent);
    f.detectChanges();
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/reportes/indicadores')).flush({
      desde: '2025-03-01', hasta: '2025-03-31', citas: { ...conteo, pacientes_atendidos: 2 },
      especialidades: [{ ...conteo, nombre: '=1+1' }], medicos: [], seguridad: { ingresos: 4 }
    });
    expect(f.nativeElement.textContent).toContain('75,0 %');
    const csv = f.componentInstance.csv();
    expect(csv).toContain('"\'=1+1"');
    expect(csv).toContain('"Citas";"Todas";"5";"1";"3";"1";"1";"75,0";"25,0"');
    expect(f.componentInstance.porcentaje(null)).toBe('Sin datos');
  });
});
