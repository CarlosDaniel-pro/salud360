import {
  Component
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  FormsModule
} from '@angular/forms';

import {
  IonicModule
} from '@ionic/angular';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import { mensajeDeError } from '../../servicios/errores';

import {
  AuthService
} from '../../servicios/auth';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonicModule
  ]
})
export class LoginPage {

  correoElectronico = '';
  password = '';
  mostrarPassword = false;
  procesando = false;
  mensajeError = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    ruta: ActivatedRoute
  ) {

    if (ruta.snapshot.queryParamMap.get('motivo') === 'expirada') {
      this.mensajeError = 'Su sesión terminó. Inicie sesión nuevamente.';
    }
  }

  iniciarSesion(): void {

    this.mensajeError = '';

    if (
      this.correoElectronico.trim() === '' ||
      this.password.trim() === ''
    ) {

      this.mensajeError =
        'Ingrese el correo y la contraseña.';

      return;
    }

    this.procesando = true;

    this.authService.iniciarSesion(
      this.correoElectronico.trim(),
      this.password
    ).subscribe({

      next: (respuesta) => {

        this.procesando = false;

        // La administración se hace solo desde la aplicación web.
        if (respuesta.usuario.rol_usuario === 'Admin') {
          this.mensajeError =
            'La cuenta de administrador se usa solo en la aplicación web.';
          return;
        }

        this.authService.guardarSesion(respuesta);

        this.router.navigateByUrl('/tabs/citas', { replaceUrl: true });
      },

      error: (error) => {

        this.procesando = false;

        this.mensajeError =
          mensajeDeError(error, 'No se pudo iniciar sesión.');
      }
    });
  }

  cambiarVisibilidad(): void {

    this.mostrarPassword =
      !this.mostrarPassword;
  }

  regresar(): void {

    this.router.navigateByUrl(
      '/tabs/inicio'
    );
  }
}