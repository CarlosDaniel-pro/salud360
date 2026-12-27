import { inject } from '@angular/core';
import {
  HttpInterceptorFn
} from '@angular/common/http';

import {
  AuthService
} from '../servicios/auth';

export const authInterceptor:
  HttpInterceptorFn = (req, next) => {

    const authService =
      inject(AuthService);

    const token =
      authService.obtenerToken();

    if (!token) {
      return next(req);
    }

    const peticionConToken =
      req.clone({
        setHeaders: {
          Authorization:
            `Bearer ${token}`
        }
      });

    return next(peticionConToken);
  };