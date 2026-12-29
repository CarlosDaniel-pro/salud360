import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../environments/environment';
import { AuthService, Rol } from './auth';
import { CitasService } from './citas';

function entrar(rol_usuario: Rol): void {
  TestBed.inject(AuthService).guardarSesion({
    mensaje: '', token: 't',
    usuario: { id_usuario: 7, correo_electronico: 'a@b.c', rol_usuario, nombres: 'Ana', apellidos: 'Paz' }
  });
}

describe('CitasService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); localStorage.clear(); });

  it('PM-01 el médico pide solo su agenda', () => {
    entrar('Medico');
    TestBed.inject(CitasService).obtenerCitas().subscribe();
    http.expectOne(`${environment.apiUrl}/medico/citas/7?todas=true`).flush([]);
  });

  it('PM-02 la recepcionista pide todas las citas', () => {
    entrar('Recepcionista');
    TestBed.inject(CitasService).obtenerCitas().subscribe();
    http.expectOne(`${environment.apiUrl}/citas`).flush([]);
  });
});
