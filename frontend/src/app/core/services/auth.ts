import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;

  login(credenciales: { correo: string; contrasena: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credenciales);
  }

  // Toda la lógica de almacenamiento vive aquí en el servicio
  guardarSesion(token: string, usuario: any) {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    localStorage.setItem('rol', usuario.rol_usuario);
  }

  // La verificación en dos pasos entrega un token nuevo para la misma sesión.
  cambiarToken(token: string) {
    localStorage.setItem('token', token);
  }

  getUsuarioLogueado() {
    const usuarioStr = localStorage.getItem('usuario');
    return usuarioStr ? JSON.parse(usuarioStr) : null;
  }

  // Método auxiliar requerido por la agenda unificada
  getUsuarioActual() {
    return this.getUsuarioLogueado();
  }

  getIdUsuario(): number | null {
    const usuario = this.getUsuarioLogueado();
    return usuario ? usuario.id_usuario : null;
  }

  // Obtener el rol del usuario directamente desde localStorage o el objeto
  getRol(): string {
    return localStorage.getItem('rol') || '';
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  // Lee la fecha de vencimiento del token. No valida la firma: eso lo hace el servidor.
  sesionVigente(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const datos = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(datos)).exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  rutaInicio(): string {
    switch (this.getRol()) {
      case 'Admin': return '/admin/inicio';
      case 'Medico': return '/medico/agenda';
      case 'Recepcionista': return '/recepcionista/agenda';
      default: return '/login';
    }
  }

  // Solo borra los datos de la sesión, no todo el almacenamiento del navegador.
  cerrarSesion() {
    ['token', 'usuario', 'rol'].forEach((clave) => localStorage.removeItem(clave));
  }
}