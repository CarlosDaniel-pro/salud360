import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { MedicosPage } from './medicos.page';

describe('MedicosPage', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [MedicosPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(MedicosPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
