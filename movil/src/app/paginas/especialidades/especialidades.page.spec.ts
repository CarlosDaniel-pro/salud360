import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { EspecialidadesPage } from './especialidades.page';

describe('EspecialidadesPage', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [EspecialidadesPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(EspecialidadesPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
