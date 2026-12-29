import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';
import Swal from 'sweetalert2';
import { Cupo, fechaLocal } from '../../../core/utils/citas';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agenda.html',
  styleUrls: ['./agenda.css']
})
export class AgendaComponent implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  nombreDoctor: string = 'Doctor';
  citasMedicas: any[] = [];
  citasDeHoyFiltradas: any[] = [];
  
  citaSeleccionada: any = null;
  citaParaCancelar: any = null;
  citaParaModificar: any = null; // <--- Añadido para recepcionista
  hoy: string = fechaLocal();
  cupos: Cupo[] | null = null;
  cupoSeleccionado: Cupo | null = null;

  filtroEstadoModal: string = '';
  citasModalFiltradas: any[] = [];

  // Control de roles y filtros globales
  rolUsuario: string = '';
  medicos: any[] = [];
  idMedicoFiltro: string = '';

  // Fecha seleccionada actualmente en el mini calendario (Formato YYYY-MM-DD)
  fechaSeleccionada: string = '';

  mesActualTexto: string = '';
  diasMes: { numero: number | null, fechaStr: string, esHoy: boolean }[] = [];

  mostrarAlertaFinalizada: boolean = false;
  mensajeAlerta: string = '';

  ngOnInit() {
    // Detectamos el rol del usuario conectado usando tu AuthService
    const usuarioActual = this.authService.getUsuarioActual();
    this.rolUsuario = usuarioActual?.rol_usuario || usuarioActual?.rol || 'Medico';

    if (this.rolUsuario === 'Recepcionista') {
      this.nombreDoctor = 'Recepcionista';
      this.cargarDatosRecepcionista();
      this.cargarMedicos();
      this.cargarTodasLasCitas(); // <--- Carga directa sin pasar por ID de médico
    } else {
      this.cargarDatosDoctor();
      this.cargarCitas(); // <--- Carga específica para médicos
    }
    
    this.generarMiniCalendario();
  }

  // Método para actualizar las citas del modal según el estado seleccionado (ej: Pendiente, Finalizada, etc.)
  filtrarCitasModal() {
    if (!this.filtroEstadoModal) {
      this.citasModalFiltradas = this.citasMedicas;
    } else {
      this.citasModalFiltradas = this.citasMedicas.filter(c => 
        c.estado?.toLowerCase() === this.filtroEstadoModal.toLowerCase()
      );
    }
    this.cdr.detectChanges();
  }

  // Prepara los datos al abrir el modal de todas las citas
  abrirModalTodasLasCitas() {
    this.filtroEstadoModal = '';
    this.citasModalFiltradas = this.citasMedicas;
    this.cdr.detectChanges();
  }

  cargarDatosRecepcionista() {
    const idUsuario = this.authService.getIdUsuario();
    if (!idUsuario) {
      this.nombreDoctor = 'Recepcionista';
      return;
    }

    this.http.get<any>(`${environment.apiUrl}/recepcionista/perfil/${idUsuario}`).subscribe({
      next: (data) => {
        if (data && data.nombres) {
          this.nombreDoctor = `${data.nombres} ${data.apellidos}`;
          this.cdr.detectChanges();
        } else {
          this.nombreDoctor = 'Recepcionista';
        }
      },
      error: (err) => {
        console.error('No se pudo cargar el perfil del recepcionista', err);
        this.nombreDoctor = 'Recepcionista';
      }
    });
  }

cargarDatosDoctor() {
    const idUsuario = this.authService.getIdUsuario();
    if (!idUsuario) return;

    this.http.get<any>(`${environment.apiUrl}/medico/perfil/${idUsuario}`).subscribe({
      next: (data) => {
        if (data && data.nombres) {
          this.nombreDoctor = `${data.nombres} ${data.apellidos}`;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('No se pudo cargar el perfil del doctor', err);
      }
    });
  }

  cargarMedicos() {
    this.http.get<any[]>(`${environment.apiUrl}/medicos`).subscribe({
      next: (data) => {
        this.medicos = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error al cargar médicos:', err)
    });
  }

  cargarCitas() {
    const idUsuario = this.authService.getIdUsuario();
    if (!idUsuario) return;

    // ?todas=true: el médico también ve sus citas finalizadas y canceladas
    this.http.get<any[]>(`${environment.apiUrl}/medico/citas/${idUsuario}?todas=true`).subscribe({
      next: (data) => {
        this.procesarCitasCargadas(data);
      },
      error: (err) => {
        console.error('Error al cargar las citas del médico:', err);
      }
    });
  }

  // Cargar todas las citas si es recepcionista
  cargarTodasLasCitas() {
    this.http.get<any[]>(`${environment.apiUrl}/citas`).subscribe({
      next: (data) => {
        this.procesarCitasCargadas(data);
      },
      error: (err) => console.error('Error al cargar todas las citas:', err)
    });
  }

  procesarCitasCargadas(data: any[]) {
    this.citasMedicas = data;
    const hoy = fechaLocal(new Date());
    this.fechaSeleccionada = hoy;
    this.filtrarCitasPorFecha(hoy);
    this.cdr.detectChanges();
  }

  // Filtrar citas por médico seleccionado (Rol Recepcionista)
  filtrarPorMedico() {
    if (!this.idMedicoFiltro) {
      this.citasDeHoyFiltradas = this.citasMedicas.filter(c => c.fecha?.startsWith(this.fechaSeleccionada));
    } else {
      this.citasDeHoyFiltradas = this.citasMedicas.filter(c => 
        String(c.id_medico) === String(this.idMedicoFiltro) && c.fecha?.startsWith(this.fechaSeleccionada)
      );
    }
    if (this.citasDeHoyFiltradas.length > 0) {
      this.citaSeleccionada = this.citasDeHoyFiltradas[0];
    } else {
      this.citaSeleccionada = null;
    }
    this.cdr.detectChanges();
  }

  // Meses que se avanzó o retrocedió desde el actual
  desfaseMes: number = 0;

  cambiarMes(cambio: number) {
    this.desfaseMes += cambio;
    this.generarMiniCalendario();
  }

  generarMiniCalendario() {
    const ahora = new Date();
    const visible = new Date(ahora.getFullYear(), ahora.getMonth() + this.desfaseMes, 1);
    const anio = visible.getFullYear();
    const mes = visible.getMonth();

    const nombresMeses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    this.mesActualTexto = `${nombresMeses[mes]} de ${anio}`;

    const primerDiaIndex = new Date(anio, mes, 1).getDay();
    const ultimoDia = new Date(anio, mes + 1, 0).getDate();
    const hoyStr = fechaLocal(ahora);

    let dias: { numero: number | null, fechaStr: string, esHoy: boolean }[] = [];

    for (let i = 0; i < (primerDiaIndex === 0 ? 6 : primerDiaIndex - 1); i++) {
      dias.push({ numero: null, fechaStr: '', esHoy: false });
    }

    for (let i = 1; i <= ultimoDia; i++) {
      const mesF = String(mes + 1).padStart(2, '0');
      const diaF = String(i).padStart(2, '0');
      const fechaStr = `${anio}-${mesF}-${diaF}`;
      dias.push({
        numero: i,
        fechaStr: fechaStr,
        esHoy: fechaStr === hoyStr
      });
    }

    this.diasMes = dias;
  }

  seleccionarFecha(fechaStr: string) {
    if (!fechaStr) return;
    this.fechaSeleccionada = fechaStr;
    if (this.rolUsuario === 'Recepcionista' && this.idMedicoFiltro) {
      this.filtrarPorMedico();
    } else {
      this.filtrarCitasPorFecha(fechaStr);
    }
  }

  filtrarCitasPorFecha(fechaStr: string) {
    if (this.rolUsuario === 'Recepcionista' && this.idMedicoFiltro) {
      this.filtrarPorMedico();
      return;
    }
    this.citasDeHoyFiltradas = this.citasMedicas.filter(c => c.fecha?.startsWith(fechaStr));
    
    if (this.citasDeHoyFiltradas.length > 0) {
      this.citaSeleccionada = this.citasDeHoyFiltradas[0];
    } else {
      this.citaSeleccionada = null;
    }
    this.cdr.detectChanges();
  }

  seleccionarCita(cita: any) {
    this.citaSeleccionada = cita;
  }

  prepararModificacion(cita: any) {
    this.citaParaModificar = { ...cita };
    this.cargarCupos();
  }

  /** Horas libres del médico; incluye la que ya ocupa esta cita. */
  cargarCupos() {
    this.cupos = null;
    this.cupoSeleccionado = null;
    const cita = this.citaParaModificar;
    if (!cita?.fecha) return;
    const fecha = cita.fecha;
    this.http.get<Cupo[]>(`${environment.apiUrl}/medicos/${cita.id_medico}/cupos?fecha=${fecha}&sin=${cita.id_cita}`).subscribe({
      next: (data) => {
        if (this.citaParaModificar === cita && cita.fecha === fecha) {
          this.cupos = data;
          this.cupoSeleccionado = data.find(c => c.hora_inicio === cita.hora_inicio.slice(0, 5)) || null;
        }
        this.cdr.detectChanges();
      },
      error: (err) => this.avisarError(err, 'No se pudieron consultar las horas libres.')
    });
  }

  private avisarError(err: any, porDefecto: string) {
    Swal.fire('Error', err?.error?.error || porDefecto, 'error');
  }

  guardarModificacionCita() {
    if (!this.citaParaModificar || !this.cupoSeleccionado) return;
    const cambio = { fecha: this.citaParaModificar.fecha, ...this.cupoSeleccionado };
    this.http.put(`${environment.apiUrl}/citas/${this.citaParaModificar.id || this.citaParaModificar.id_cita}`, cambio).subscribe({
      next: () => {
        Swal.fire('Cita reprogramada', '', 'success');
        if (this.rolUsuario === 'Recepcionista') {
          this.cargarTodasLasCitas();
        } else {
          this.cargarCitas();
        }
        this.citaParaModificar = null;
      },
      error: (err) => this.avisarError(err, 'No se pudo reprogramar la cita.')
    });
  }

  prepararCancelacion(cita: any) {
    this.citaParaCancelar = cita;
  }

  marcarAtendido(cita: any) {
    this.http.patch(`${environment.apiUrl}/citas/${cita.id || cita.id_cita}/atender`, {}).subscribe({
      next: () => {
        cita.estado = 'Finalizada';
        this.filtrarCitasPorFecha(this.fechaSeleccionada);
        
        this.mensajeAlerta = `¡La cita con ${cita.paciente} ha sido marcada como Finalizada!`;
        this.mostrarAlertaFinalizada = true;
        
        setTimeout(() => {
          this.mostrarAlertaFinalizada = false;
          this.cdr.detectChanges();
        }, 4000);

        this.cdr.detectChanges();
      },
      error: (err) => this.avisarError(err, 'No se pudo finalizar la cita.')
    });
  }

  confirmarCancelacion() {
    if (!this.citaParaCancelar) return;

    this.http.patch(`${environment.apiUrl}/citas/${this.citaParaCancelar.id || this.citaParaCancelar.id_cita}/cancelar`, {}).subscribe({
      next: () => {
        if (this.rolUsuario === 'Recepcionista') {
          this.cargarTodasLasCitas();
        } else {
          this.cargarCitas();
        }
        this.citaParaCancelar = null;
      },
      error: (err) => {
        this.avisarError(err, 'No se pudo cancelar la cita.');
      }
    });
  }
}