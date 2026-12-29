import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from './auth';

export interface Cita {
  id_cita: number;
  id_medico: number;
  id_paciente: number;
  id_especialidad: number | null;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  motivo: string | null;
  estado: string;
  observaciones: string | null;
  medico: string;
  paciente: string;
  especialidad: string | null;
}

export interface Cupo {
  hora_inicio: string;
  hora_fin: string;
}

export interface NuevaCita extends Cupo {
  id_paciente: number;
  id_medico: number;
  id_especialidad: number;
  fecha: string;
  motivo: string;
  observaciones: string;
}

@Injectable({ providedIn: 'root' })
export class CitasService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient, private auth: AuthService) {}

  /** El médico recibe solo su agenda; la recepcionista, todas las citas. */
  obtenerCitas(): Observable<Cita[]> {
    const usuario = this.auth.obtenerUsuario();
    return usuario?.rol_usuario === 'Medico'
      ? this.http.get<Cita[]>(`${this.apiUrl}/medico/citas/${usuario.id_usuario}?todas=true`)
      : this.http.get<Cita[]>(`${this.apiUrl}/citas`);
  }

  /** Horas libres del médico. Al reprogramar se indica la cita, para que su hora también aparezca. */
  obtenerCupos(idMedico: number, fecha: string, idCita?: number): Observable<Cupo[]> {
    const sin = idCita ? `&sin=${idCita}` : '';
    return this.http.get<Cupo[]>(`${this.apiUrl}/medicos/${idMedico}/cupos?fecha=${fecha}${sin}`);
  }

  agendar(cita: NuevaCita): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/citas`, cita);
  }

  reprogramar(idCita: number, cambio: Cupo & { fecha: string }): Observable<unknown> {
    return this.http.put(`${this.apiUrl}/citas/${idCita}`, cambio);
  }

  cancelar(idCita: number): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/citas/${idCita}/cancelar`, {});
  }
}
