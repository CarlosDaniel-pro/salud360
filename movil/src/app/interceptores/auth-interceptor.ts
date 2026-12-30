import { Injector, inject } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, switchMap, throwError, timeout } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from '../servicios/auth';
import { MfaService } from '../servicios/mfa';

const ESPERA_MAXIMA = 10000;
const CODIGOS_MFA = ['MFA_REQUERIDA', 'MFA_SIN_CONFIGURAR'];

/** Envía el token solo a la API, limita la espera y cierra la sesión cuando deja de ser válida. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  // MfaService usa HttpClient: se busca solo cuando hace falta, para no crear una dependencia circular.
  const inyector = inject(Injector);

  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const esLogin = req.url.endsWith('/auth/login');

  const enviar = (): Observable<HttpEvent<unknown>> => {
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

  // Si la API pide el segundo factor, lo solicita y repite la misma operación.
  // La espera máxima no cuenta el tiempo que tarda el usuario en escribir el código.
  return enviar().pipe(
    catchError((error: HttpErrorResponse) => {
      const codigo = error.error?.codigo;
      if (error.status !== 403 || !CODIGOS_MFA.includes(codigo)) return throwError(() => error);
      return inyector.get(MfaService).verificar(codigo).pipe(
        switchMap((nuevo) => nuevo ? enviar() : throwError(() => error))
      );
    })
  );
};
