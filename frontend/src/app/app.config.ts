import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
// Importamos el proveedor HTTP
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { sesionInterceptor } from './core/interceptors/sesion.interceptor'; 

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([sesionInterceptor])) // Lo inyectamos aquí
  ]
};