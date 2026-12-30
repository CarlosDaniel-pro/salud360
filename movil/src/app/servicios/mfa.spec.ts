import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { VerificacionMfaComponent } from '../componentes/verificacion-mfa/verificacion-mfa.component';
import { authInterceptor } from '../interceptores/auth-interceptor';
import { AuthService } from './auth';
import { MfaService } from './mfa';

describe('Verificación en dos pasos en la app', () => {
  const url = `${environment.apiUrl}/citas`;
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [VerificacionMfaComponent],
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.guardarSesion({
      mensaje: '', token: 'anterior',
      usuario: { id_usuario: 4, correo_electronico: 'a', rol_usuario: 'Recepcionista', nombres: 'R', apellidos: 'R' }
    });
  });
  afterEach(() => { http.verify(); localStorage.clear(); });

  const negar = (codigo: string) =>
    http.expectOne(url).flush({ error: 'x', codigo }, { status: 403, statusText: 'x' });

  it('PM-11 configura la aplicación de códigos, verifica y repite la operación', () => {
    let guardada = false;
    TestBed.inject(HttpClient).post(url, { id_paciente: 1 }).subscribe(() => (guardada = true));
    negar('MFA_SIN_CONFIGURAR');

    const cuadro = TestBed.createComponent(VerificacionMfaComponent);
    cuadro.componentInstance.pedido = 'MFA_SIN_CONFIGURAR';
    cuadro.detectChanges();
    const c = cuadro.componentInstance;
    c.contrasena = 'clave';
    c.continuar();
    http.expectOne(`${environment.apiUrl}/mfa/activar`).flush({ secreto: 'ABC', enlace: 'otpauth://x', qr: 'data:image/gif;base64,' });
    expect(cuadro.nativeElement.textContent).toContain('ABC');
    c.codigo = '123456';
    c.continuar();
    http.expectOne(`${environment.apiUrl}/mfa/verificar`).flush({ token: 'nuevo' });

    const segundo = http.expectOne(url);
    expect(segundo.request.headers.get('Authorization')).toBe('Bearer nuevo');
    expect(segundo.request.body).toEqual({ id_paciente: 1 });
    segundo.flush({});
    expect(guardada).toBeTrue();
  });

  it('PM-12 un código errado se puede corregir y cancelar conserva la sesión', () => {
    let estado = 0;
    TestBed.inject(HttpClient).post(url, {}).subscribe({ error: (e) => (estado = e.status) });
    negar('MFA_REQUERIDA');
    const c = TestBed.createComponent(VerificacionMfaComponent).componentInstance;
    c.codigo = '000000';
    c.continuar();
    http.expectOne(`${environment.apiUrl}/mfa/verificar`).flush({ error: 'El código no es correcto.' }, { status: 400, statusText: 'x' });
    expect(c.mensajeError).toContain('no es correcto');
    expect(estado).toBe(0);
    c.cancelar();
    expect(estado).toBe(403);
    expect(auth.obtenerToken()).toBe('anterior');
    TestBed.inject(MfaService).pedido$.subscribe((p) => expect(p).toBeNull());
  });
});
