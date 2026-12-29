import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { TabsPage } from './tabs.page';

describe('TabsPage', () => {
  it('se crea correctamente', () => {
    TestBed.configureTestingModule({
      imports: [TabsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    expect(TestBed.createComponent(TabsPage).componentInstance).toBeTruthy();
  });
});
