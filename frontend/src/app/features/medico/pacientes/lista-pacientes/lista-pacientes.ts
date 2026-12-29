import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { PacienteService } from '../../../../core/services/paciente';
import { AuthService } from '../../../../core/services/auth';
import Swal from 'sweetalert2';
import { Cupo, fechaLocal } from '../../../../core/utils/citas';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-lista-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lista-pacientes.html',
  styleUrls: ['./lista-pacientes.css']
})
export class ListaPacientesComponent implements OnInit {
  private pacienteService = inject(PacienteService);
  private authService = inject(AuthService);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  
  pacientes: any[] = [];
  cargando: boolean = true;
  pacienteSeleccionado: any = null;
  rolUsuario: string = '';

  // Variables para filtros y paginación
  filtroTexto: string = '';
  filtroEstado: string = 'todos'; 
  limiteRegistros: number = 5;    
  paginaActual: number = 1;

  // Control de edición y creación de pacientes
  editandoPaciente: boolean = false;
  pacienteActual = {
    id_paciente: null,
    cedula: '',
    telefono: '',
    nombres: '',
    apellidos: '',
    direccion: '',
    fecha_nacimiento: '',
    sexo: 'M'
  };

  pacienteParaEliminar: any = null;

  // Listas para los desplegables del offcanvas de citas
  especialidades: any[] = [];
  medicosDisponibles: any[] = [];

  nuevaCita = {
    id_especialidad: '',
    id_medico: '',
    fecha: '',
    motivo: '',
    observaciones: ''
  };

  // Horas libres del médico en la fecha elegida (RF_06)
  hoy: string = fechaLocal();
  cupos: Cupo[] | null = null;
  cupoSeleccionado: Cupo | null = null;

  ngOnInit() {
    const usuario = this.authService.getUsuarioLogueado();
    this.rolUsuario = usuario?.rol_usuario || usuario?.rol || 'Recepcionista';
    
    this.cargarLista();
    this.cargarEspecialidades();
  }

  // --- GETTERS DE FILTRADO Y PAGINACIÓN ---
  get pacientesFiltrados(): any[] {
    return this.pacientes.filter(paciente => {
      const nombreCompleto = `${paciente.nombres} ${paciente.apellidos}`.toLowerCase();
      const coincideNombre = nombreCompleto.includes(this.filtroTexto.toLowerCase()) || 
                             (paciente.cedula && paciente.cedula.includes(this.filtroTexto));
      
      let coincideEstado = true;
      const estadoPaciente = paciente.estado !== false; 
      
      if (this.filtroEstado === 'activo') {
        coincideEstado = estadoPaciente === true;
      } else if (this.filtroEstado === 'inactivo') {
        coincideEstado = estadoPaciente === false;
      }

      return coincideNombre && coincideEstado;
    });
  }

  get pacientesPaginados(): any[] {
    const inicio = (this.paginaActual - 1) * this.limiteRegistros;
    const fin = inicio + Number(this.limiteRegistros);
    return this.pacientesFiltrados.slice(inicio, fin);
  }

  get totalPaginas(): number {
    return Math.ceil(this.pacientesFiltrados.length / this.limiteRegistros);
  }

  get arregloPaginas(): number[] {
    return Array(this.totalPaginas).fill(0).map((x, i) => i + 1);
  }

  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
    }
  }

  resetearPaginacion() {
    this.paginaActual = 1;
  }

  cargarLista() {
    this.cargando = true;
    this.pacienteService.getPacientes().subscribe({
      next: (data: any) => {
        // Ordenamos para que los últimos agregados salgan primero
        this.pacientes = data.sort((a: any, b: any) => b.id_paciente - a.id_paciente);
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error al cargar pacientes', err);
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  cargarEspecialidades() {
    this.http.get<any[]>(`${environment.apiUrl}/especialidades`).subscribe({
      next: (data) => {
        this.especialidades = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error al cargar especialidades', err)
    });
  }

  cargarCupos() {
    this.cupos = null;
    this.cupoSeleccionado = null;
    const { id_medico, fecha } = this.nuevaCita;
    if (!id_medico || !fecha) return;
    this.http.get<Cupo[]>(`${environment.apiUrl}/medicos/${id_medico}/cupos?fecha=${fecha}`).subscribe({
      next: (data) => {
        // Se ignora una respuesta atrasada si ya cambió el médico o la fecha
        if (id_medico === this.nuevaCita.id_medico && fecha === this.nuevaCita.fecha) this.cupos = data;
        this.cdr.detectChanges();
      },
      error: (err) => Swal.fire('Error', err?.error?.error || 'No se pudieron consultar las horas libres.', 'error')
    });
  }

  onEspecialidadChange(idEspecialidad: any) {
    this.nuevaCita.id_medico = '';
    this.cargarCupos();
    if (!idEspecialidad) {
      this.medicosDisponibles = [];
      return;
    }
    this.http.get<any[]>(`${environment.apiUrl}/medicos/especialidad/${idEspecialidad}`).subscribe({
      next: (data) => {
        this.medicosDisponibles = data;
        this.cdr.detectChanges();
      },
      error: () => this.medicosDisponibles = []
    });
  }

  seleccionarParaCita(paciente: any) {
    this.pacienteSeleccionado = paciente;
    this.nuevaCita = {
      id_especialidad: '',
      id_medico: '',
      fecha: '',
      motivo: '',
      observaciones: ''
    };
    this.medicosDisponibles = [];
    this.cargarCupos();
    this.cdr.detectChanges();
  }

  guardarCita() {
    if (!this.cupoSeleccionado) {
      Swal.fire('Atención', 'Seleccione especialidad, médico, fecha y una hora libre.', 'warning');
      return;
    }
    const datosCita = {
      id_paciente: this.pacienteSeleccionado.id_paciente,
      ...this.nuevaCita,
      ...this.cupoSeleccionado
    };

    this.http.post(`${environment.apiUrl}/citas`, datosCita).subscribe({
      next: () => {
        Swal.fire('¡Éxito!', 'Cita agendada exitosamente', 'success');
      },
      error: (err) => {
        Swal.fire('No se agendó la cita', err?.error?.error || 'No se pudo guardar la cita.', 'error');
        this.cargarCupos();
      }
    });
  }

  // --- MÉTODOS DE GESTIÓN DE PACIENTES (RECEPCIONISTA) ---
  prepararNuevoPaciente() {
    this.editandoPaciente = false;
    this.pacienteActual = {
      id_paciente: null,
      cedula: '',
      telefono: '',
      nombres: '',
      apellidos: '',
      direccion: '',
      fecha_nacimiento: '',
      sexo: 'M'
    };
    this.cdr.detectChanges();
  }

  prepararEditarPaciente(paciente: any) {
    this.editandoPaciente = true;
    this.pacienteActual = { ...paciente };
    this.cdr.detectChanges();
  }

  guardarPacienteModal() {
    if (!/^\d{10}$/.test(this.pacienteActual.cedula || '')) {
      Swal.fire('Atención', 'La cédula debe tener exactamente 10 dígitos.', 'warning');
      return;
    }

    if (this.editandoPaciente && this.pacienteActual.id_paciente) {
      this.http.put(`${environment.apiUrl}/pacientes/${this.pacienteActual.id_paciente}`, this.pacienteActual).subscribe({
        next: () => {
          Swal.fire('¡Actualizado!', 'Paciente actualizado exitosamente', 'success');
          this.cargarLista();
        },
        error: (err) => {
          console.error('Error al actualizar paciente', err);
          Swal.fire('Error', err?.error?.error || 'No se pudo actualizar el paciente.', 'error');
        }
      });
    } else {
      this.http.post(`${environment.apiUrl}/pacientes`, this.pacienteActual).subscribe({
        next: () => {
          Swal.fire('¡Registrado!', 'Paciente registrado exitosamente', 'success');
          this.cargarLista();
        },
        error: (err) => {
          console.error('Error al registrar paciente', err);
          Swal.fire('Error', err?.error?.error || 'No se pudo registrar el paciente.', 'error');
        }
      });
    }
  }

  confirmarEliminacionPaciente(paciente: any) {
    Swal.fire({
      title: '¿Dar de baja al paciente?',
      text: "El paciente quedará inactivo en el sistema y no podrá acceder a nuevas acciones.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, dar de baja',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.patch(`${environment.apiUrl}/pacientes/${paciente.id_paciente}/desactivar`, {}).subscribe({
          next: () => {
            // Actualizamos el estado localmente de inmediato para que el filtro y la vista reaccionen al instante
            paciente.estado = false;
            this.cargarLista(); // Recargamos la lista desde el backend
            Swal.fire('¡Desactivado!', 'El paciente ha sido dado de baja correctamente.', 'success');
          },
          error: (err) => {
            console.error('Error al desactivar paciente', err);
            Swal.fire('Error', err?.error?.error || 'No se pudo desactivar el paciente.', 'error');
          }
        });
      }
    });
  }
}