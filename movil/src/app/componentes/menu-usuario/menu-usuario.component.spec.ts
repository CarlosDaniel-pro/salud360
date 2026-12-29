import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { MenuUsuarioComponent } from './menu-usuario.component';

describe('MenuUsuarioComponent', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [MenuUsuarioComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    expect(TestBed.createComponent(MenuUsuarioComponent).componentInstance).toBeTruthy();
  });
});
