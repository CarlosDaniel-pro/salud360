import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';
import { environment } from '../../../environments/environment';

const API = `${environment.apiUrl}/`;

// Agrega el token solo a la API propia y cierra la sesión cuando deja de ser válida.
export const sesionInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();
  const esApi = req.url.startsWith(API);
  const esLogin = req.url === `${API}auth/login`;

  const peticion = esApi && !esLogin && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      // Se compara el token para que una respuesta tardía no cierre una sesión nueva.
      if (esApi && !esLogin && error.status === 401 && authService.getToken() === token) {
        authService.cerrarSesion();
        router.navigate(['/login'], { queryParams: { motivo: 'expirada' } });
      }
      return throwError(() => error);
    })
  );
};
