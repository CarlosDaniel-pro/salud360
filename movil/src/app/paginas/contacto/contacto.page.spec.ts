import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ContactoPage } from './contacto.page';

describe('ContactoPage', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [ContactoPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(ContactoPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
