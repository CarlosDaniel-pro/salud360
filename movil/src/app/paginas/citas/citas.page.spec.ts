import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { FormularioCitaComponent, fechaLocal } from '../../componentes/formulario-cita/formulario-cita.component';
import { AuthService, Rol } from '../../servicios/auth';
import { CitasPage } from './citas.page';

const CITA = {
  id_cita: 5, id_medico: 1, id_paciente: 2, id_especialidad: 1, fecha: fechaLocal(),
  hora_inicio: '09:00:00', hora_fin: '09:30:00', motivo: 'Control', estado: 'Agendada', observaciones: null,
  medico: 'Mario Uno', paciente: 'Paula Dos', especialidad: 'Medicina General'
};

describe('Citas en la app', () => {
  let http: HttpTestingController;

  function abrir(rol_usuario: Rol): ComponentFixture<CitasPage> {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CitasPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).guardarSesion({
      mensaje: '', token: 't',
      usuario: { id_usuario: 4, correo_electronico: 'a', rol_usuario, nombres: 'Rita', apellidos: 'R' }
    });
    const fixture = TestBed.createComponent(CitasPage);
    fixture.detectChanges();
    http.expectOne((r) => r.url.includes('/citas'))
      .flush([CITA, { ...CITA, id_cita: 6, estado: 'Cancelada' }]);
    return fixture;
  }
  afterEach(() => localStorage.clear());

  it('PM-08 la recepcionista puede agendar y cambiar solo las citas agendadas', () => {
    const html = abrir('Recepcionista').nativeElement as HTMLElement;
    expect(html.querySelector('.boton-nueva')).toBeTruthy();
    expect(html.querySelectorAll('.acciones-cita').length).toBe(1);
  });

  it('PM-09 el médico consulta su agenda, sin acciones, y ve el aviso del día', () => {
    const html = abrir('Medico').nativeElement as HTMLElement;
    expect(html.querySelector('.boton-nueva')).toBeNull();
    expect(html.querySelector('.acciones-cita')).toBeNull();
    expect(html.textContent).toContain('Hay 1 cita pendiente para hoy.');
  });

  it('PM-13 muestra los avisos sin leer y los marca al abrirlos', () => {
    const f = abrir('Medico');
    http.expectOne(`${environment.apiUrl}/notificaciones`).flush({
      no_leidas: 1, citas_hoy: 1, citas_manana: 0,
      notificaciones: [{ id: 3, tipo: 'Reprogramada', fecha: '2027-01-04', hora: '08:00', leida: false, paciente: 'Paula Dos', medico: 'Mario Uno' }]
    });
    const html = f.nativeElement as HTMLElement;
    (html.querySelector('.avisos button') as HTMLElement).click();
    f.detectChanges();
    expect(html.textContent).toContain('Cita reprogramada: Paula Dos');
    const envio = http.expectOne((r) => r.method === 'PATCH');
    expect(envio.request.body).toEqual({ hasta: 3 });
    envio.flush({});
    expect(html.querySelector('.avisos ion-badge')).toBeNull();
  });

  it('PM-10 el formulario solo guarda con los datos completos y avisa si la hora se ocupó', () => {
    abrir('Recepcionista');
    const f = TestBed.createComponent(FormularioCitaComponent);
    f.detectChanges();
    const c = f.componentInstance;
    c.guardar();
    http.expectNone((r) => r.method === 'POST');
    c.elegirPaciente({ id_paciente: 2, cedula: '1', nombres: 'P', apellidos: 'D', estado: true });
    c.idEspecialidad = 1;
    c.idMedico = 1;
    c.fecha = '2027-01-04';
    c.cupo = { hora_inicio: '08:00', hora_fin: '08:30' };
    c.guardar();
    const envio = http.expectOne((r) => r.method === 'POST' && r.url === `${environment.apiUrl}/citas`);
    expect(envio.request.body.hora_fin).toBe('08:30');
    envio.flush({ error: 'Conflicto de Agenda para este médico.' }, { status: 400, statusText: 'x' });
    expect(c.mensajeError).toContain('Conflicto de Agenda');
    http.expectOne((r) => r.url.includes('/medicos/1/cupos'));
    expect(c.cupo).toBeNull();
  });
});
