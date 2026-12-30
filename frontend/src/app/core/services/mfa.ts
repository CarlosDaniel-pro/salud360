import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, firstValueFrom, from, shareReplay } from 'rxjs';
import Swal from 'sweetalert2';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth';

export type CodigoMfa = 'MFA_REQUERIDA' | 'MFA_SIN_CONFIGURAR';

interface Activacion {
  secreto: string;
  enlace: string;
  qr: string;
}

/** Pide el segundo factor cuando la API lo exige para una operación crítica (RFC-01). */
@Injectable({ providedIn: 'root' })
export class MfaService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.apiUrl}/mfa`;
  private enCurso: Observable<string | null> | null = null;

  /** Devuelve el token nuevo, o null si el usuario cancela. Varias peticiones comparten un solo cuadro. */
  verificar(codigo: CodigoMfa): Observable<string | null> {
    this.enCurso ??= from(codigo === 'MFA_SIN_CONFIGURAR' ? this.configurar() : this.pedirCodigo()).pipe(
      finalize(() => (this.enCurso = null)),
      shareReplay(1)
    );
    return this.enCurso;
  }

  /** Para quien perdió el teléfono. Devuelve true si se restableció. */
  async restablecer(idUsuario: number, nombre: string): Promise<boolean> {
    const { isConfirmed } = await Swal.fire({
      title: '¿Restablecer la verificación en dos pasos?',
      text: `${nombre} tendrá que configurar otra vez su aplicación de códigos. Confirme antes su identidad.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#198754',
      confirmButtonText: 'Sí, restablecer',
      cancelButtonText: 'Cancelar'
    });
    if (!isConfirmed) return false;
    try {
      await firstValueFrom(this.http.delete(`${environment.apiUrl}/usuarios/${idUsuario}/mfa`));
      await Swal.fire('Verificación restablecida', '', 'success');
      return true;
    } catch (error: any) {
      await Swal.fire('Error', error?.error?.error || 'No se pudo restablecer.', 'error');
      return false;
    }
  }

  // Un formulario de Bootstrap abierto no deja escribir fuera de él: el cuadro se muestra dentro.
  private base() {
    return {
      target: (document.querySelector('.modal.show') as HTMLElement) ?? 'body',
      showCancelButton: true,
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#198754',
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading()
    };
  }

  private async configurar(): Promise<string | null> {
    const { value } = await Swal.fire<Activacion>({
      ...this.base(),
      title: 'Active la verificación en dos pasos',
      text: 'Los cambios en Salud360 necesitan un código de su teléfono. Instale una aplicación como Google Authenticator y confirme su contraseña.',
      input: 'password',
      inputLabel: 'Contraseña',
      inputAttributes: { autocomplete: 'current-password' },
      confirmButtonText: 'Continuar',
      preConfirm: (contrasena: string) =>
        this.enviar<Activacion>('activar', { contrasena }, 'Escriba su contraseña.', !!contrasena)
    });
    return value ? this.pedirCodigo(value) : null;
  }

  private async pedirCodigo(nueva?: Activacion): Promise<string | null> {
    const { value } = await Swal.fire<{ token: string }>({
      ...this.base(),
      title: nueva ? 'Escanee el código QR' : 'Verificación en dos pasos',
      // El secreto y la imagen los genera la API; no contienen texto del usuario.
      html: nueva
        ? `<img src="${nueva.qr}" alt="Código QR para la aplicación de códigos" width="200" height="200">
           <p class="small mb-1">Si no puede escanearlo, escriba esta clave en la aplicación:</p>
           <code class="user-select-all text-break">${nueva.secreto}</code>`
        : 'Escriba el código de 6 dígitos que muestra su aplicación.',
      input: 'text',
      inputLabel: 'Código de 6 dígitos',
      inputAttributes: { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6' },
      confirmButtonText: 'Verificar',
      preConfirm: (codigo: string) =>
        this.enviar<{ token: string }>('verificar', { codigo }, 'Escriba los 6 dígitos.', /^\d{6}$/.test(codigo))
    });
    if (!value) return null;
    this.auth.cambiarToken(value.token);
    return value.token;
  }

  /** Si hay un error, lo muestra en el mismo cuadro y permite corregir. */
  private async enviar<T>(ruta: string, cuerpo: object, aviso: string, valido: boolean): Promise<T | false> {
    if (!valido) {
      Swal.showValidationMessage(aviso);
      return false;
    }
    try {
      return await firstValueFrom(this.http.post<T>(`${this.url}/${ruta}`, cuerpo));
    } catch (error: any) {
      Swal.showValidationMessage(error?.error?.error || 'No se pudo conectar con el servidor.');
      return false;
    }
  }
}
