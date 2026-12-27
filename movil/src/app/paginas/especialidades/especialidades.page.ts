import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import {
  EspecialidadesService
} from '../../servicios/especialidades';
import { MenuUsuarioComponent } from "src/app/componentes/menu-usuario/menu-usuario.component";

@Component({
  selector: 'app-especialidades',
  templateUrl: './especialidades.page.html',
  styleUrls: ['./especialidades.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MenuUsuarioComponent
]
})
export class EspecialidadesPage implements OnInit {

  especialidades: any[] = [];
  textoBuscar = '';
  mensajeError = '';

  constructor(
    private servicio: EspecialidadesService
  ) {}

  ngOnInit() {
    this.cargarEspecialidades();
  }

  cargarEspecialidades() {

    this.servicio.obtenerEspecialidades().subscribe({

      next: (respuesta) => {
        this.especialidades = respuesta.especialidades;
        this.mensajeError = '';
      },

      error: (error) => {
        console.error(error);
        this.mensajeError =
          'No se pudieron cargar las especialidades.';
      }
    });
  }

 get especialidadesFiltradas(): any[] {

  const texto =
    this.textoBuscar
      .toLowerCase()
      .trim();

  const especialidadesUnicas =
    this.especialidades.filter(
      (especialidad, posicion, arreglo) => {

        const nombre =
          especialidad.nombres
            .toLowerCase()
            .trim();

        return posicion ===
          arreglo.findIndex(item =>
            item.nombres
              .toLowerCase()
              .trim() === nombre
          );
      }
    );

  return especialidadesUnicas.filter(
    especialidad => {

      const nombre =
        especialidad.nombres
          .toLowerCase();

      const descripcion =
        especialidad.descripcion
          ?.toLowerCase() || '';

      return (
        nombre.includes(texto) ||
        descripcion.includes(texto)
      );
    }
  );
}
}