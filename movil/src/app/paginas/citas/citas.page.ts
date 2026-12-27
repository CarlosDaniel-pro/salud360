import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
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
    MenuUsuarioComponent
  ]
})
export class CitasPage implements OnInit {

  citas: Cita[] = [];
  filtro = 'todas';
  mensajeError = '';
  usuario: UsuarioSesion | null = null;

  constructor(
    private citasService: CitasService,
    private authService: AuthService,
    private changeDetector:
      ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.usuario =
      this.authService.obtenerUsuario();

    this.cargarCitas();
  }

  cargarCitas(): void {

    this.citasService
      .obtenerCitas()
      .subscribe({

        next: (respuesta) => {

          this.citas =
            respuesta.citas || [];

          this.mensajeError = '';

          this.changeDetector
            .detectChanges();
        },

        error: (error) => {

          console.error(error);

          this.mensajeError =
            error.error?.mensaje ||
            error.message ||
            'No se pudieron consultar las citas.';

          this.changeDetector
            .detectChanges();
        }
      });
  }

  get citasFiltradas(): Cita[] {

    const hoy =
      this.obtenerFechaActual();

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

  obtenerNombrePrincipal(
    cita: Cita
  ): string {

    return (
      cita.paciente_nombres +
      ' ' +
      cita.paciente_apellidos
    );
  }

  obtenerSubtitulo(
    cita: Cita
  ): string {

    return (
      cita.especialidad ||
      'Paciente sin especialidad'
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

      case 'EN ATENCION':
      case 'EN_ATENCION':
        return 'warning';

      default:
        return 'medium';
    }
  }

  private obtenerFechaActual():
    string {

    const fecha = new Date();

    const anio =
      fecha.getFullYear();

    const mes = String(
      fecha.getMonth() + 1
    ).padStart(2, '0');

    const dia = String(
      fecha.getDate()
    ).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }
}