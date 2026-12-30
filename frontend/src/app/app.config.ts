import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
// Importamos el proveedor HTTP
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { mfaInterceptor } from './core/interceptors/mfa.interceptor';
import { sesionInterceptor } from './core/interceptors/sesion.interceptor'; 

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([mfaInterceptor, sesionInterceptor])) // Lo inyectamos aquí
  ]
};