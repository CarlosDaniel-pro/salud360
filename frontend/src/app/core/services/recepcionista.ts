import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Recepcionista {
  id?: number; 
  cedula: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string; 
  correo_electronico?: string; 
  contrasena?: string; // <-- Propiedad agregada para el registro
  estado?: boolean; // <-- Agrégalo aquí
  id_usuario?: number;
  mfa?: boolean; // true si ya activó la verificación en dos pasos
  sexo?: string; // <-- Propiedad agregada para el registro
}

@Injectable({
  providedIn: 'root'
})
export class RecepcionistaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/recepcionistas`;

  getRecepcionistas(): Observable<Recepcionista[]> {
    return this.http.get<Recepcionista[]>(this.apiUrl);
  }

  crearRecepcionista(recepcionista: Recepcionista): Observable<any> {
    return this.http.post(this.apiUrl, recepcionista);
  }

  actualizarRecepcionista(id: number, recepcionista: Partial<Recepcionista>): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, recepcionista);
  }

  desactivarRecepcionista(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/desactivar`, {});
  }
}