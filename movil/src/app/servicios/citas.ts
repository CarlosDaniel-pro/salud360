import {
  Injectable
} from '@angular/core';

import {
  CapacitorHttp
} from '@capacitor/core';

import {
  Observable,
  from,
  map
} from 'rxjs';
import {
  environment
} from '../../environments/environment';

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
  medico_nombres: string;
  medico_apellidos: string;
  paciente_nombres: string;
  paciente_apellidos: string;
  especialidad: string | null;
}

export interface RespuestaCitas {
  mensaje: string;
  rol: string;
  total: number;
  citas: Cita[];
}

@Injectable({
  providedIn: 'root'
})
export class CitasService {

  private apiUrl =
  `${environment.apiUrl}/citas`;

  obtenerCitas():
    Observable<RespuestaCitas> {

    const token =
      localStorage.getItem(
        'salud360_token_v2'
      );

    return from(
      CapacitorHttp.get({

        url: this.apiUrl,

        headers: {
          Authorization:
            `Bearer ${token || ''}`
        }
      })
    ).pipe(

      map(respuesta => {

        if (
          respuesta.status < 200 ||
          respuesta.status >= 300
        ) {

          throw new Error(
            respuesta.data?.mensaje ||
            'No se pudieron consultar las citas.'
          );
        }

        const datos =
          typeof respuesta.data === 'string'
            ? JSON.parse(respuesta.data)
            : respuesta.data;

        return datos as RespuestaCitas;
      })
    );
  }
}