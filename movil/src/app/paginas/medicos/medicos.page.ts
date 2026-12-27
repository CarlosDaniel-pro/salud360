import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonicModule,
  LoadingController
} from '@ionic/angular';

import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  Medico,
  MedicosService
} from '../../servicios/medicos';

import {
  MenuUsuarioComponent
} from '../../componentes/menu-usuario/menu-usuario.component';

@Component({
  selector: 'app-medicos',
  templateUrl: './medicos.page.html',
  styleUrls: ['./medicos.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MenuUsuarioComponent
  ]
})
export class MedicosPage implements OnInit {

  medicos: Medico[] = [];
  textoBuscar = '';
  mensajeError = '';

  medicoSeleccionado: Medico | null = null;
  horarios: any[] = [];

  mostrarHorarios = false;
  cargandoHorarios = false;
  mensajeHorarios = '';

  constructor(
    private medicosService: MedicosService,
    private loadingController: LoadingController,
    private changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarMedicos();
  }

  cargarMedicos(): void {

    this.medicosService
      .obtenerMedicos()
      .subscribe({

        next: async (respuesta) => {

          console.log(
            'Médicos recibidos:',
            respuesta
          );

          this.medicos =
            respuesta.medicos || [];

          this.mensajeError = '';

          await this.cerrarLoading();

          this.changeDetector.detectChanges();
        },

        error: async (error) => {

          console.error(error);

          this.mensajeError =
            error.error?.mensaje ||
            error.message ||
            'No se pudieron consultar los médicos.';

          await this.cerrarLoading();

          this.changeDetector.detectChanges();
        }

      });
  }

  get medicosFiltrados(): Medico[] {

    const texto =
      this.textoBuscar
        .toLowerCase()
        .trim();

    return this.medicos.filter(medico =>
      medico.nombres
        .toLowerCase()
        .includes(texto) ||

      medico.apellidos
        .toLowerCase()
        .includes(texto) ||

      medico.especialidades
        .toLowerCase()
        .includes(texto)
    );
  }

  verHorarios(medico: Medico): void {

    this.medicoSeleccionado = medico;

    this.horarios = [];

    this.mensajeHorarios = '';

    this.cargandoHorarios = true;

    this.mostrarHorarios = true;

    this.medicosService
      .obtenerHorarios(
        medico.id_medico
      )
      .subscribe({

        next: (respuesta) => {

          this.horarios =
            respuesta.horarios || [];

          if (this.horarios.length === 0) {

            this.mensajeHorarios =
              'Este médico no tiene horarios registrados.';

          }

          this.cargandoHorarios = false;

          this.changeDetector.detectChanges();
        },

        error: (error) => {

          console.error(error);

          this.cargandoHorarios = false;

          this.mensajeHorarios =
            'No se pudieron consultar los horarios.';

          this.changeDetector.detectChanges();
        }

      });
  }

  cerrarHorarios(): void {

    this.mostrarHorarios = false;

    this.medicoSeleccionado = null;

    this.horarios = [];

    this.mensajeHorarios = '';

  }

  obtenerDia(numero: number): string {

    const dias = [
      '',
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo'
    ];

    return dias[numero];
  }

  private async cerrarLoading():
    Promise<void> {

    try {

      await this.loadingController.dismiss();

    } catch {

      // No había una ventana de carga abierta.

    }
  }
}