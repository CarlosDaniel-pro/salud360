import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

// Mejora la navegación. La protección real está en el servidor.
export const rolGuard: CanActivateFn = (ruta) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.sesionVigente()) {
    const habiaSesion = authService.getToken() !== null;
    authService.cerrarSesion();
    return router.createUrlTree(['/login'], habiaSesion ? { queryParams: { motivo: 'expirada' } } : {});
  }
  const roles = (ruta.data['roles'] ?? []) as string[];
  return roles.includes(authService.getRol()) || router.parseUrl(authService.rutaInicio());
};
