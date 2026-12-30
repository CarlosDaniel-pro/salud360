import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { CodigoMfa, MfaService } from '../services/mfa';

const CODIGOS: CodigoMfa[] = ['MFA_REQUERIDA', 'MFA_SIN_CONFIGURAR'];

// Cuando la API pide el segundo factor, lo solicita y repite la misma operación.
// Va antes de sesionInterceptor, que agrega el token vigente en cada intento.
export const mfaInterceptor: HttpInterceptorFn = (req, next) => {
  const mfa = inject(MfaService);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const codigo = error.error?.codigo;
      if (error.status !== 403 || !CODIGOS.includes(codigo)) return throwError(() => error);
      return mfa.verificar(codigo).pipe(
        switchMap((token) => (token ? next(req) : throwError(() => error)))
      );
    })
  );
};
