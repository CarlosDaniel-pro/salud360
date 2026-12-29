import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Especialidad {
  id_especialidad: number;
  nombre: string;
  descripcion: string | null;
}

@Injectable({ providedIn: 'root' })
export class EspecialidadesService {

  constructor(private http: HttpClient) {}

  obtenerEspecialidades(): Observable<Especialidad[]> {
    return this.http.get<Especialidad[]>(`${environment.apiUrl}/publico/especialidades`);
  }
}
