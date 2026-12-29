import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import {
  EspecialidadesService
} from '../../servicios/especialidades';
import { mensajeDeError } from '../../servicios/errores';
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
        this.especialidades = respuesta;
        this.mensajeError = '';
      },

      error: (error) => {
        console.error(error);
        this.mensajeError =
          mensajeDeError(error, 'No se pudieron cargar las especialidades.');
      }
    });
  }

 get especialidadesFiltradas(): any[] {

  const texto =
    this.textoBuscar
      .toLowerCase()
      .trim();

  return this.especialidades.filter(
    especialidad => {

      const nombre =
        especialidad.nombre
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