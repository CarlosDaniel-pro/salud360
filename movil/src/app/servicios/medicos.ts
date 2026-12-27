import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  environment
} from '../../environments/environment';

export interface Medico {
  id_medico: number;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  numero_licencia: string;
  especialidades: string;
}

export interface RespuestaMedicos {
  mensaje: string;
  total: number;
  medicos: Medico[];
}

@Injectable({
  providedIn: 'root'
})
export class MedicosService {

  private apiUrl =
  `${environment.apiUrl}/medicos`;

  constructor(
    private http: HttpClient
  ) {}

  obtenerMedicos():
    Observable<RespuestaMedicos> {

    return this.http.get<RespuestaMedicos>(
      `${this.apiUrl}?t=${Date.now()}`
    );
  }

  obtenerHorarios(
    idMedico: number
  ): Observable<any> {

    return this.http.get<any>(
      `${this.apiUrl}/${idMedico}/horarios?t=${Date.now()}`
    );
  }
}