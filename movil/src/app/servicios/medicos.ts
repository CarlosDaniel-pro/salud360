import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Medico {
  id_medico: number;
  nombres: string;
  apellidos: string;
  especialidades: string;
}

export interface Horario {
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
}

@Injectable({ providedIn: 'root' })
export class MedicosService {

  constructor(private http: HttpClient) {}

  obtenerMedicos(): Observable<Medico[]> {
    return this.http.get<Medico[]>(`${environment.apiUrl}/publico/medicos`);
  }

  obtenerHorarios(idMedico: number): Observable<Horario[]> {
    return this.http.get<Horario[]>(`${environment.apiUrl}/publico/medicos/${idMedico}/horarios`);
  }

  /** Exige sesión: se usa al agendar. */
  porEspecialidad(idEspecialidad: number): Observable<Pick<Medico, 'id_medico' | 'nombres' | 'apellidos'>[]> {
    return this.http.get<Medico[]>(`${environment.apiUrl}/medicos/especialidad/${idEspecialidad}`);
  }
}
