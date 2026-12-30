import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { mensajeDeError } from '../../servicios/errores';
import { Activacion, CodigoMfa, MfaService } from '../../servicios/mfa';

/** Pide el código de 6 dígitos y, la primera vez, ayuda a configurar la aplicación de códigos. */
@Component({
  selector: 'app-verificacion-mfa',
  templateUrl: './verificacion-mfa.component.html',
  // Mismo aspecto que el formulario de citas.
  styleUrls: ['../formulario-cita/formulario-cita.component.scss', './verificacion-mfa.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class VerificacionMfaComponent {

  @Input() pedido: CodigoMfa = 'MFA_REQUERIDA';

  contrasena = '';
  codigo = '';
  activacion: Activacion | null = null;
  procesando = false;
  mensajeError = '';

  constructor(private mfa: MfaService, private cambios: ChangeDetectorRef) {}

  get faltaContrasena(): boolean {
    return this.pedido === 'MFA_SIN_CONFIGURAR' && !this.activacion;
  }

  get completo(): boolean {
    return this.faltaContrasena ? this.contrasena !== '' : /^\d{6}$/.test(this.codigo);
  }

  continuar(): void {
    if (!this.completo || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    if (this.faltaContrasena) {
      this.mfa.activar(this.contrasena).subscribe({
        next: (datos) => {
          this.activacion = datos;
          this.contrasena = '';
          this.listo();
        },
        error: (e) => this.fallo(e)
      });
    } else {
      this.mfa.enviarCodigo(this.codigo).subscribe({ error: (e) => this.fallo(e) });
    }
  }

  /** Android entrega los enlaces otpauth:// a la aplicación de códigos instalada. */
  abrirAplicacion(): void {
    window.location.href = this.activacion!.enlace;
  }

  cancelar(): void {
    this.mfa.cancelar();
  }

  private fallo(error: unknown): void {
    this.mensajeError = mensajeDeError(error, 'No se pudo verificar.');
    this.codigo = '';
    this.listo();
  }

  private listo(): void {
    this.procesando = false;
    this.cambios.detectChanges();
  }
}
