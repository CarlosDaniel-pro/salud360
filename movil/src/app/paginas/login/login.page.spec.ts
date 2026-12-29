import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../servicios/auth';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  it('PM-07 la cuenta de administrador no entra en la app', () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const pagina = TestBed.createComponent(LoginPage).componentInstance;
    pagina.correoElectronico = 'admin@prueba.local';
    pagina.password = 'x';
    pagina.iniciarSesion();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/auth/login`).flush({
      mensaje: '', token: 't',
      usuario: { id_usuario: 1, correo_electronico: 'a', rol_usuario: 'Admin', nombres: 'A', apellidos: 'B' }
    });
    expect(TestBed.inject(AuthService).estaAutenticado()).toBeFalse();
    expect(pagina.mensajeError).toContain('aplicación web');
  });
});
