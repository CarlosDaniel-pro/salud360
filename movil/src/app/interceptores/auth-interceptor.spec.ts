import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { authGuard } from '../guards/auth-guard';
import { AuthService } from '../servicios/auth';
import { mensajeDeError } from '../servicios/errores';
import { authInterceptor } from './auth-interceptor';

describe('Sesión y conexión', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  const url = `${environment.apiUrl}/citas`;
  const pasar = () => TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.guardarSesion({
      mensaje: '', token: 'abc',
      usuario: { id_usuario: 1, correo_electronico: 'a@b.c', rol_usuario: 'Medico', nombres: 'A', apellidos: 'B' }
    });
  });
  afterEach(() => localStorage.clear());

  it('PM-03 envía el token a la API y no a otros sitios', () => {
    TestBed.inject(HttpClient).get(url).subscribe();
    TestBed.inject(HttpClient).get('https://ejemplo.com/x').subscribe();
    expect(http.expectOne(url).request.headers.get('Authorization')).toBe('Bearer abc');
    expect(http.expectOne('https://ejemplo.com/x').request.headers.has('Authorization')).toBeFalse();
  });

  it('PM-04 una respuesta 401 cierra la sesión y lleva al inicio de sesión', () => {
    const ir = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    TestBed.inject(HttpClient).get(url).subscribe({ error: () => {} });
    http.expectOne(url).flush({}, { status: 401, statusText: 'x' });
    expect(auth.estaAutenticado()).toBeFalse();
    expect(ir).toHaveBeenCalledWith(['/login'], { queryParams: { motivo: 'expirada' } });
  });

  it('PM-05 sin conexión o sin respuesta muestra un mensaje claro', fakeAsync(() => {
    const mensajes: string[] = [];
    const pedir = () => TestBed.inject(HttpClient).get(url)
      .subscribe({ error: (e) => mensajes.push(mensajeDeError(e, 'otro')) });
    pedir();
    http.expectOne(url).error(new ProgressEvent('error'));
    pedir();
    http.expectOne(url);
    tick(10001);
    expect(mensajes[0]).toContain('conexión a Internet');
    expect(mensajes[1]).toContain('tardó demasiado');
  }));

  it('PM-06 sin sesión no se entra a las citas', () => {
    expect(pasar()).toBeTrue();
    auth.cerrarSesion();
    expect(pasar() instanceof UrlTree).toBeTrue();
  });
});
