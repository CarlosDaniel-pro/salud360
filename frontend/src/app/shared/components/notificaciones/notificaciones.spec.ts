import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Notificaciones } from './notificaciones';

describe('Avisos de citas', () => {
  it('PW-08 muestra los avisos sin leer y los marca al abrir la lista', () => {
    TestBed.configureTestingModule({
      imports: [Notificaciones],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(Notificaciones);
    f.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush({
      no_leidas: 1, citas_hoy: 2, citas_manana: 0,
      notificaciones: [{ id: 9, tipo: 'Cancelada', fecha: '2027-01-04', hora: '08:00', leida: false, paciente: 'Paula Dos', medico: 'Mario Uno' }]
    });
    expect(f.nativeElement.querySelector('.badge').textContent).toBe('1');
    f.nativeElement.querySelector('button').click();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Cita cancelada: Paula Dos');
    expect(f.nativeElement.textContent).toContain('04/01/2027, 08:00');
    const envio = http.expectOne((r) => r.method === 'PATCH');
    expect(envio.request.body).toEqual({ hasta: 9 });
    envio.flush({ leidas: 1 });
    expect(f.nativeElement.querySelector('.badge')).toBeNull();
    f.destroy();
  });
});
