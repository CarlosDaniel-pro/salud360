import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { InicioPage } from './inicio.page';

describe('InicioPage', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [InicioPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(InicioPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
