import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Cita, CitasService, Cupo } from '../../servicios/citas';
import { Especialidad, EspecialidadesService } from '../../servicios/especialidades';
import { mensajeDeError } from '../../servicios/errores';
import { Medico, MedicosService } from '../../servicios/medicos';
import { Paciente, PacientesService } from '../../servicios/pacientes';

/** Fecha local en formato AAAA-MM-DD. toISOString usa UTC y de noche daría el día siguiente. */
export function fechaLocal(fecha = new Date()): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Registra una cita nueva o, si recibe una, la reprograma. Solo ofrece horas libres. */
@Component({
  selector: 'app-formulario-cita',
  templateUrl: './formulario-cita.component.html',
  styleUrls: ['./formulario-cita.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class FormularioCitaComponent implements OnInit {

  @Input() cita: Cita | null = null;
  @Output() cerrar = new EventEmitter<void>();
  @Output() guardada = new EventEmitter<void>();

  readonly hoy = fechaLocal();

  pacientes: Paciente[] = [];
  especialidades: Especialidad[] = [];
  medicos: Pick<Medico, 'id_medico' | 'nombres' | 'apellidos'>[] = [];
  cupos: Cupo[] | null = null;

  textoPaciente = '';
  paciente: Paciente | null = null;
  idEspecialidad: number | null = null;
  idMedico: number | null = null;
  fecha = '';
  cupo: Cupo | null = null;
  motivo = '';
  observaciones = '';

  procesando = false;
  mensajeError = '';

  constructor(
    private citas: CitasService,
    private pacientesService: PacientesService,
    private especialidadesService: EspecialidadesService,
    private medicosService: MedicosService,
    private cambios: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (this.cita) {
      this.idMedico = this.cita.id_medico;
      this.fecha = this.cita.fecha < this.hoy ? '' : this.cita.fecha;
      this.cargarCupos();
      return;
    }
    this.pacientesService.obtenerActivos().subscribe({
      next: (lista) => { this.pacientes = lista; this.cambios.detectChanges(); },
      error: (e) => this.fallo(e, 'No se pudieron consultar los pacientes.')
    });
    this.especialidadesService.obtenerEspecialidades().subscribe({
      next: (lista) => { this.especialidades = lista; this.cambios.detectChanges(); },
      error: (e) => this.fallo(e, 'No se pudieron consultar las especialidades.')
    });
  }

  get pacientesEncontrados(): Paciente[] {
    const texto = this.textoPaciente.trim().toLowerCase();
    if (texto.length < 2) return [];
    return this.pacientes
      .filter((p) => `${p.nombres} ${p.apellidos} ${p.cedula}`.toLowerCase().includes(texto))
      .slice(0, 5);
  }

  get completa(): boolean {
    return !!this.cupo && !!this.fecha && (!!this.cita || (!!this.paciente && !!this.idMedico));
  }

  elegirPaciente(paciente: Paciente | null): void {
    this.paciente = paciente;
    this.textoPaciente = '';
  }

  cambiarEspecialidad(): void {
    this.medicos = [];
    this.idMedico = null;
    this.cargarCupos();
    if (!this.idEspecialidad) return;
    this.medicosService.porEspecialidad(this.idEspecialidad).subscribe({
      next: (lista) => { this.medicos = lista; this.cambios.detectChanges(); },
      error: (e) => this.fallo(e, 'No se pudieron consultar los médicos.')
    });
  }

  cargarCupos(): void {
    this.cupo = null;
    this.cupos = null;
    this.mensajeError = '';
    if (!this.idMedico || !this.fecha) return;
    const pedido = `${this.idMedico}|${this.fecha}`;
    this.citas.obtenerCupos(this.idMedico, this.fecha, this.cita?.id_cita).subscribe({
      next: (lista) => {
        // Se ignora una respuesta atrasada si el usuario ya cambió de médico o de fecha.
        if (pedido === `${this.idMedico}|${this.fecha}`) this.cupos = lista;
        this.cambios.detectChanges();
      },
      error: (e) => this.fallo(e, 'No se pudieron consultar las horas libres.')
    });
  }

  guardar(): void {
    if (!this.completa || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    const horario = { fecha: this.fecha, ...this.cupo! };
    const peticion = this.cita
      ? this.citas.reprogramar(this.cita.id_cita, horario)
      : this.citas.agendar({
          ...horario,
          id_paciente: this.paciente!.id_paciente,
          id_medico: this.idMedico!,
          id_especialidad: this.idEspecialidad!,
          motivo: this.motivo.trim(),
          observaciones: this.observaciones.trim()
        });

    peticion.subscribe({
      next: () => this.guardada.emit(),
      error: (e) => {
        // Otra persona pudo ocupar la hora: se vuelven a pedir las libres.
        const mensaje = mensajeDeError(e, 'No se pudo guardar la cita.');
        this.procesando = false;
        this.cargarCupos();
        this.mensajeError = mensaje;
        this.cambios.detectChanges();
      }
    });
  }

  private fallo(error: unknown, porDefecto: string): void {
    this.mensajeError = mensajeDeError(error, porDefecto);
    this.cambios.detectChanges();
  }
}
