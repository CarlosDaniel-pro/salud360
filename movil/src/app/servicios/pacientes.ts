import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Paciente {
  id_paciente: number;
  cedula: string;
  nombres: string;
  apellidos: string;
  estado: boolean;
}

@Injectable({ providedIn: 'root' })
export class PacientesService {

  constructor(private http: HttpClient) {}

  obtenerActivos(): Observable<Paciente[]> {
    return this.http.get<Paciente[]>(`${environment.apiUrl}/pacientes`)
      .pipe(map((pacientes) => pacientes.filter((paciente) => paciente.estado)));
  }
}
