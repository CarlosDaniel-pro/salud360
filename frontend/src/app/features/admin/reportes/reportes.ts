import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { fechaLocal } from '../../../core/utils/citas';

export interface Conteo {
  nombre?: string;
  total: number;
  agendadas: number;
  finalizadas: number;
  canceladas: number;
  sin_cerrar: number;
  atencion_pct: number | null;
  cancelacion_pct: number | null;
}

export interface Reporte {
  desde: string;
  hasta: string;
  citas: Conteo & { pacientes_atendidos: number };
  especialidades: Conteo[];
  medicos: Conteo[];
  seguridad: Record<string, number>;
}

/** Reporte de indicadores del administrador. No incluye datos de pacientes (RF_03). */
@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './reportes.html'
})
export class ReportesComponent implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  desde = fechaLocal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  hasta = fechaLocal(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  reporte: Reporte | null = null;
  mensajeError = '';

  readonly seguridad = [
    ['ingresos', 'Ingresos correctos'],
    ['ingresos_fallidos', 'Ingresos fallidos'],
    ['bloqueos', 'Ingresos bloqueados'],
    ['accesos_rechazados', 'Accesos rechazados'],
    ['operaciones_criticas', 'Operaciones críticas'],
    ['mfa_correctas', 'Códigos correctos (MFA)'],
    ['mfa_fallidas', 'Verificaciones fallidas (MFA)']
  ];

  ngOnInit() {
    this.consultar();
  }

  consultar() {
    this.mensajeError = '';
    this.http
      .get<Reporte>(`${environment.apiUrl}/reportes/indicadores`, { params: { desde: this.desde, hasta: this.hasta } })
      .subscribe({
        next: (r) => {
          this.reporte = r;
          this.cdr.detectChanges();
        },
        error: (e) => {
          this.reporte = null;
          this.mensajeError = e?.error?.error || 'No se pudo consultar el reporte.';
          this.cdr.detectChanges();
        }
      });
  }

  get tablas() {
    return [
      { titulo: 'Por especialidad', filas: this.reporte?.especialidades ?? [] },
      { titulo: 'Por médico', filas: this.reporte?.medicos ?? [] }
    ];
  }

  porcentaje(valor: number | null): string {
    return valor === null ? 'Sin datos' : `${valor.toFixed(1).replace('.', ',')} %`;
  }

  /** Separado por punto y coma, como lo abre Excel en español. */
  csv(): string {
    const r = this.reporte!;
    const celda = (v: unknown) => {
      let texto = String(v ?? '');
      // Un nombre que empieza con = + - @ se ejecutaría como fórmula en la hoja de cálculo.
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
      return `"${texto.replace(/"/g, '""')}"`;
    };
    const fila = (grupo: string, c: Conteo) => [grupo, c.nombre ?? 'Todas', c.total, c.agendadas, c.finalizadas, c.canceladas,
      c.sin_cerrar, c.atencion_pct?.toFixed(1).replace('.', ','), c.cancelacion_pct?.toFixed(1).replace('.', ',')];
    return [
      ['Período', r.desde, r.hasta],
      ['Grupo', 'Nombre', 'Total', 'Agendadas', 'Finalizadas', 'Canceladas', 'Sin cerrar', 'Atención %', 'Cancelación %'],
      fila('Citas', r.citas),
      ...r.especialidades.map((e) => fila('Especialidad', e)),
      ...r.medicos.map((m) => fila('Médico', m)),
      ...this.seguridad.map(([clave, titulo]) => ['Seguridad', titulo, r.seguridad[clave]])
    ].map((f) => f.map(celda).join(';')).join('\r\n');
  }

  descargar() {
    const enlace = document.createElement('a');
    // La marca inicial (BOM) hace que Excel reconozca las tildes.
    enlace.href = URL.createObjectURL(new Blob(['\uFEFF' + this.csv()], { type: 'text/csv;charset=utf-8' }));
    enlace.download = `indicadores_${this.reporte!.desde}_${this.reporte!.hasta}.csv`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  }
}
