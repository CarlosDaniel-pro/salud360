import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  loginForm: FormGroup = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', Validators.required]
  });

  mensajeError: string =
    this.ruta.snapshot.queryParamMap.get('motivo') === 'expirada'
      ? 'Su sesión expiró. Inicie sesión nuevamente.'
      : '';

  ingresar() {
    if (this.loginForm.invalid) {
      this.mensajeError = 'Por favor, ingrese su correo y contraseña para continuar.';
      setTimeout(() => this.mensajeError = '', 3000);
      return; 
    }

    this.authService.login(this.loginForm.value).subscribe({
      next: (respuesta) => {
        // Delegamos el almacenamiento al servicio
        this.authService.guardarSesion(respuesta.token, respuesta.usuario);

        this.router.navigateByUrl(this.authService.rutaInicio());
      },
      error: (err) => {
        if (err.status === 429) {
          this.mensajeError = err.error?.error;
        } else if (err.status === 0 || err.status >= 500) {
          this.mensajeError = 'No se pudo conectar con el servidor. Intente más tarde.';
        } else {
          this.mensajeError = 'Credenciales incorrectas. Verifique e intente nuevamente.';
        }
        this.cdr.detectChanges();
      }
    });
  }
}