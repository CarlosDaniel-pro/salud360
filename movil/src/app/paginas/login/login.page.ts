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
  Router
} from '@angular/router';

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
    private router: Router
  ) {}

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

        this.authService.guardarSesion(
          respuesta
        );

        this.procesando = false;

        this.router.navigateByUrl(
          '/tabs/inicio',
          {
            replaceUrl: true
          }
        );
      },

      error: (error) => {

        console.error(
          'Error de inicio de sesión:',
          error
        );

        this.procesando = false;

        if (
          error.name === 'TimeoutError'
        ) {

          this.mensajeError =
            'El servidor tardó demasiado en responder.';

        } else if (
          error.status === 0
        ) {

          this.mensajeError =
            'No se pudo conectar con el servidor.';

        } else {

          this.mensajeError =
            error.error?.mensaje ||
            'Correo o contraseña incorrectos.';
        }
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