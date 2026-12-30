import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export type Rol = 'Admin' | 'Medico' | 'Recepcionista';

export interface UsuarioSesion {
  id_usuario: number;
  correo_electronico: string;
  rol_usuario: Rol;
  nombres: string;
  apellidos: string;
}

export interface RespuestaLogin {
  mensaje: string;
  token: string;
  usuario: UsuarioSesion;
}

const TOKEN = 'salud360_token_v3';
const USUARIO = 'salud360_usuario_v3';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private usuarioSubject = new BehaviorSubject<UsuarioSesion | null>(this.leerUsuarioGuardado());

  usuarioActual$ = this.usuarioSubject.asObservable();

  constructor(private http: HttpClient) {}

  iniciarSesion(correo: string, contrasena: string): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(`${environment.apiUrl}/auth/login`, { correo, contrasena });
  }

  guardarSesion(respuesta: RespuestaLogin): void {
    localStorage.setItem(TOKEN, respuesta.token);
    localStorage.setItem(USUARIO, JSON.stringify(respuesta.usuario));
    this.usuarioSubject.next(respuesta.usuario);
  }

  /** La verificación en dos pasos entrega un token nuevo para la misma sesión. */
  cambiarToken(token: string): void {
    localStorage.setItem(TOKEN, token);
  }

  cerrarSesion(): void {
    // Incluye las claves que usaban las versiones anteriores de la app.
    [TOKEN, USUARIO, 'salud360_token_v2', 'salud360_usuario_v2', 'salud360_token', 'salud360_usuario']
      .forEach((clave) => localStorage.removeItem(clave));
    this.usuarioSubject.next(null);
  }

  obtenerToken(): string | null {
    return localStorage.getItem(TOKEN);
  }

  obtenerUsuario(): UsuarioSesion | null {
    return this.usuarioSubject.value;
  }

  estaAutenticado(): boolean {
    return this.obtenerToken() !== null && this.obtenerUsuario() !== null;
  }

  tieneRol(rol: Rol): boolean {
    return this.obtenerUsuario()?.rol_usuario === rol;
  }

  private leerUsuarioGuardado(): UsuarioSesion | null {
    try {
      return JSON.parse(localStorage.getItem(USUARIO) || 'null') as UsuarioSesion | null;
    } catch {
      return null;
    }
  }
}
