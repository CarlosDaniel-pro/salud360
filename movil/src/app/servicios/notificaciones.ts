import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Aviso {
  id: number;
  tipo: 'Agendada' | 'Reprogramada' | 'Cancelada';
  fecha: string;
  hora: string;
  leida: boolean;
  paciente: string;
  medico: string;
}

export interface Avisos {
  no_leidas: number;
  citas_hoy: number;
  citas_manana: number;
  notificaciones: Aviso[];
}

/** Avisos de citas del usuario que inició sesión. */
@Injectable({ providedIn: 'root' })
export class NotificacionesService {

  private url = `${environment.apiUrl}/notificaciones`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<Avisos> {
    return this.http.get<Avisos>(this.url);
  }

  marcarLeidas(hasta: number): Observable<unknown> {
    return this.http.patch(`${this.url}/leidas`, { hasta });
  }
}
