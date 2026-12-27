import {
  Injectable
} from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  BehaviorSubject,
  Observable,
  timeout
} from 'rxjs';
import {
  environment
} from '../../environments/environment';

export interface UsuarioSesion {
  idUsuario: number;
  idPersona: number;
  correoElectronico: string;
  nombres: string;
  apellidos: string;
  telefono: string | null;
  rol: string;
  idMedico: number | null;
  idRecepcionista: number | null;
}

export interface RespuestaLogin {
  mensaje: string;
  token: string;
  usuario: UsuarioSesion;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl =
  `${environment.apiUrl}/auth`;

  private usuarioSubject =
    new BehaviorSubject<UsuarioSesion | null>(
      this.leerUsuarioGuardado()
    );

  usuarioActual$ =
    this.usuarioSubject.asObservable();

  constructor(
    private http: HttpClient
  ) {}

  iniciarSesion(
    correoElectronico: string,
    password: string
  ): Observable<RespuestaLogin> {

    return this.http.post<RespuestaLogin>(
      `${this.apiUrl}/login`,
      {
        correoElectronico,
        password
      }
    ).pipe(
      timeout(10000)
    );
  }

  guardarSesion(
    respuesta: RespuestaLogin
  ): void {

    localStorage.setItem(
      'salud360_token_v2',
      respuesta.token
    );

    localStorage.setItem(
      'salud360_usuario_v2',
      JSON.stringify(
        respuesta.usuario
      )
    );

    this.usuarioSubject.next(
      respuesta.usuario
    );
  }

  cerrarSesion(): void {

    localStorage.removeItem(
      'salud360_token_v2'
    );

    localStorage.removeItem(
      'salud360_usuario_v2'
    );

    /*
     * También eliminamos los datos de
     * la versión anterior.
     */
    localStorage.removeItem(
      'salud360_token'
    );

    localStorage.removeItem(
      'salud360_usuario'
    );

    this.usuarioSubject.next(null);
  }

  obtenerToken(): string | null {

    return localStorage.getItem(
      'salud360_token_v2'
    );
  }

  obtenerUsuario():
    UsuarioSesion | null {

    return this.usuarioSubject.value;
  }

  estaAutenticado(): boolean {

    return this.obtenerToken() !== null;
  }

  tieneRol(rol: string): boolean {

    return (
      this.obtenerUsuario()?.rol === rol
    );
  }

  private leerUsuarioGuardado():
    UsuarioSesion | null {

    const datos =
      localStorage.getItem(
        'salud360_usuario_v2'
      );

    if (!datos) {
      return null;
    }

    try {

      return JSON.parse(
        datos
      ) as UsuarioSesion;

    } catch {

      localStorage.removeItem(
        'salud360_usuario_v2'
      );

      return null;
    }
  }
}