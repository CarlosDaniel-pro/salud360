import {
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewChild
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  AlertController,
  IonContent,
  IonicModule
} from '@ionic/angular';

import {
  Cita,
  CitasService
} from '../../servicios/citas';

import {
  AuthService,
  UsuarioSesion
} from '../../servicios/auth';

import {
  FormularioCitaComponent,
  fechaLocal
} from '../../componentes/formulario-cita/formulario-cita.component';

import {
  Avisos,
  NotificacionesService
} from '../../servicios/notificaciones';

import { mensajeDeError } from '../../servicios/errores';

import {
  MenuUsuarioComponent
} from '../../componentes/menu-usuario/menu-usuario.component';

@Component({
  selector: 'app-citas',
  templateUrl: './citas.page.html',
  styleUrls: ['./citas.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonicModule,
    FormularioCitaComponent,
    MenuUsuarioComponent
  ]
})
export class CitasPage implements OnInit {

  @ViewChild(IonContent) contenido?: IonContent;

  citas: Cita[] = [];
  filtro = 'todas';
  mensajeError = '';
  mensajeExito = '';
  usuario: UsuarioSesion | null = null;

  avisos: Avisos | null = null;
  mostrarAvisos = false;

  mostrarFormulario = false;
  citaAReprogramar: Cita | null = null;

  constructor(
    private citasService: CitasService,
    private authService: AuthService,
    private notificaciones: NotificacionesService,
    private alertas: AlertController,
    private changeDetector:
      ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.usuario =
      this.authService.obtenerUsuario();

    this.cargarCitas();
  }

  /** Avisos de citas agendadas, reprogramadas o canceladas por otra persona. */
  private cargarAvisos(): void {
    this.notificaciones.obtener().subscribe({
      next: (avisos) => {
        this.avisos = avisos;
        this.changeDetector.detectChanges();
      },
      // Sin avisos la agenda sigue funcionando.
      error: () => {}
    });
  }

  alternarAvisos(): void {
    this.mostrarAvisos = !this.mostrarAvisos;
    const avisos = this.avisos;
    if (!this.mostrarAvisos || !avisos?.no_leidas) return;
    this.notificaciones.marcarLeidas(avisos.notificaciones[0].id).subscribe({
      next: () => {
        avisos.no_leidas = 0;
        this.changeDetector.detectChanges();
      },
      error: () => {}
    });
  }

  cargarCitas(): void {

    this.cargarAvisos();

    this.citasService
      .obtenerCitas()
      .subscribe({

        next: (respuesta) => {

          this.citas =
            respuesta;

          this.mensajeError = '';

          this.changeDetector
            .detectChanges();
        },

        error: (error) => {

          this.mensajeError =
            mensajeDeError(error, 'No se pudieron consultar las citas.');
          this.mensajeExito = '';
          this.mostrarMensaje();

          this.changeDetector
            .detectChanges();
        }
      });
  }

  /** Solo la recepcionista registra y cambia citas desde la app (RF_M02). */
  get puedeGestionar(): boolean {
    return this.usuario?.rol_usuario === 'Recepcionista';
  }

  /** Aviso de la agenda del día (RF_M03). */
  get pendientesHoy(): number {
    const hoy = fechaLocal();
    return this.citas.filter(
      cita => cita.fecha === hoy && cita.estado === 'Agendada'
    ).length;
  }

  esModificable(cita: Cita): boolean {
    return this.puedeGestionar && cita.estado === 'Agendada';
  }

  abrirFormulario(cita: Cita | null = null): void {
    this.mensajeExito = '';
    this.citaAReprogramar = cita;
    this.mostrarFormulario = true;
  }

  citaGuardada(): void {
    this.mensajeExito = this.citaAReprogramar
      ? 'La cita se reprogramó.'
      : 'La cita se agendó.';
    this.mostrarFormulario = false;
    this.mostrarMensaje();
    this.cargarCitas();
  }

  /** Los avisos están arriba: se sube la pantalla para que se vean. */
  private mostrarMensaje(): void {
    void this.contenido?.scrollToTop?.(200);
  }

  async confirmarCancelacion(cita: Cita): Promise<void> {
    const alerta = await this.alertas.create({
      header: 'Cancelar cita',
      message: `¿Cancelar la cita de ${cita.paciente}? No se puede deshacer.`,
      buttons: [
        { text: 'Volver', role: 'cancel' },
        { text: 'Cancelar cita', role: 'destructive', handler: () => this.cancelar(cita) }
      ]
    });
    await alerta.present();
  }

  cancelar(cita: Cita): void {
    this.citasService.cancelar(cita.id_cita).subscribe({
      next: () => {
        this.mensajeExito = 'La cita se canceló y la hora quedó libre.';
        this.mostrarMensaje();
        this.cargarCitas();
      },
      error: (error) => {
        this.mensajeError = mensajeDeError(error, 'No se pudo cancelar la cita.');
        this.mostrarMensaje();
        this.changeDetector.detectChanges();
      }
    });
  }

  get citasFiltradas(): Cita[] {

    const hoy =
      fechaLocal();

    return this.citas.filter(
      cita => {

        const fecha =
          cita.fecha.substring(0, 10);

        const estado =
          cita.estado.toUpperCase();

        if (
          this.filtro === 'todas'
        ) {
          return true;
        }

        if (
          this.filtro === 'hoy'
        ) {

          return (
            fecha === hoy &&
            estado !== 'CANCELADA'
          );
        }

        if (
          this.filtro === 'proximas'
        ) {

          return (
            fecha > hoy &&
            estado !== 'CANCELADA' &&
            estado !== 'FINALIZADA'
          );
        }

        if (
          this.filtro === 'historial'
        ) {

          return (
            estado === 'FINALIZADA' ||
            fecha < hoy
          );
        }

        if (
          this.filtro === 'canceladas'
        ) {

          return (
            estado === 'CANCELADA'
          );
        }

        return true;
      }
    );
  }

  obtenerSubtitulo(
    cita: Cita
  ): string {

    return (
      this.puedeGestionar
        ? `${cita.medico}${cita.especialidad ? ' · ' + cita.especialidad : ''}`
        : cita.especialidad || 'Sin especialidad'
    );
  }

  obtenerColorEstado(
    estado: string
  ): string {

    switch (
      estado.toUpperCase()
    ) {

      case 'AGENDADA':
        return 'primary';

      case 'FINALIZADA':
        return 'success';

      case 'CANCELADA':
        return 'danger';

      default:
        return 'medium';
    }
  }
}
