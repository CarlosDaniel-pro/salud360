import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError, timeout } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from '../servicios/auth';

const ESPERA_MAXIMA = 10000;

/** Envía el token solo a la API, limita la espera y cierra la sesión cuando deja de ser válida. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const esLogin = req.url.endsWith('/auth/login');
  const token = auth.obtenerToken();
  const peticion = token && !esLogin
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    timeout(ESPERA_MAXIMA),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token && !esLogin && auth.obtenerToken() === token) {
        auth.cerrarSesion();
        router.navigate(['/login'], { queryParams: { motivo: 'expirada' } });
      }
      return throwError(() => error);
    })
  );
};
