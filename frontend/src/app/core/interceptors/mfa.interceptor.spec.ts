import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MfaService } from '../services/mfa';
import { mfaInterceptor } from './mfa.interceptor';
import { sesionInterceptor } from './sesion.interceptor';

describe('Verificación en dos pasos', () => {
  const url = `${environment.apiUrl}/citas`;
  let http: HttpTestingController;
  let pedidos: string[];
  let respuesta: string | null;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('token', 'anterior');
    pedidos = [];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([mfaInterceptor, sesionInterceptor])),
        provideHttpClientTesting(),
        {
          provide: MfaService,
          useValue: {
            verificar: (codigo: string) => {
              pedidos.push(codigo);
              if (respuesta) localStorage.setItem('token', respuesta);
              return of(respuesta);
            }
          }
        }
      ]
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => localStorage.clear());

  const negar = (codigo?: string) =>
    http.expectOne(url).flush({ error: 'x', codigo }, { status: 403, statusText: 'x' });

  it('PW-04 repite la operación con el token nuevo, sin perder los datos', () => {
    respuesta = 'nuevo';
    let resultado: any;
    TestBed.inject(HttpClient).post(url, { id_paciente: 1 }).subscribe((r) => (resultado = r));
    negar('MFA_REQUERIDA');
    const segundo = http.expectOne(url);
    expect(segundo.request.headers.get('Authorization')).toBe('Bearer nuevo');
    expect(segundo.request.body).toEqual({ id_paciente: 1 });
    segundo.flush({ ok: true });
    expect(resultado).toEqual({ ok: true });
  });

  it('PW-05 si el usuario cancela no se repite y la sesión sigue abierta', () => {
    respuesta = null;
    let error: any;
    TestBed.inject(HttpClient).post(url, {}).subscribe({ error: (e) => (error = e) });
    negar('MFA_SIN_CONFIGURAR');
    http.expectNone(url);
    expect(error.status).toBe(403);
    expect(localStorage.getItem('token')).toBe('anterior');
  });

  it('PW-06 un 403 por falta de permiso no pide el código', () => {
    TestBed.inject(HttpClient).post(url, {}).subscribe({ error: () => {} });
    negar();
    expect(pedidos).toEqual([]);
  });
});
