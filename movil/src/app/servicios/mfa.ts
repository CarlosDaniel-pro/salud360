import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, map, take, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from './auth';

export type CodigoMfa = 'MFA_REQUERIDA' | 'MFA_SIN_CONFIGURAR';

export interface Activacion {
  secreto: string;
  enlace: string;
  qr: string;
}

/** Segundo factor de las operaciones críticas (RFC-01). El cuadro se muestra en AppComponent. */
@Injectable({ providedIn: 'root' })
export class MfaService {

  private pedidoSubject = new BehaviorSubject<CodigoMfa | null>(null);
  private resultado = new Subject<string | null>();
  private url = `${environment.apiUrl}/mfa`;

  /** Mientras tiene un valor, la app muestra el cuadro de verificación. */
  pedido$ = this.pedidoSubject.asObservable();

  constructor(private http: HttpClient, private auth: AuthService) {}

  /** Emite el token nuevo, o null si el usuario cancela. */
  verificar(codigo: CodigoMfa): Observable<string | null> {
    if (!this.pedidoSubject.value) this.pedidoSubject.next(codigo);
    return this.resultado.pipe(take(1));
  }

  activar(contrasena: string): Observable<Activacion> {
    return this.http.post<Activacion>(`${this.url}/activar`, { contrasena });
  }

  enviarCodigo(codigo: string): Observable<string> {
    return this.http.post<{ token: string }>(`${this.url}/verificar`, { codigo }).pipe(
      map((r) => r.token),
      tap((token) => {
        this.auth.cambiarToken(token);
        this.terminar(token);
      })
    );
  }

  cancelar(): void {
    this.terminar(null);
  }

  private terminar(token: string | null): void {
    this.pedidoSubject.next(null);
    this.resultado.next(token);
  }
}
