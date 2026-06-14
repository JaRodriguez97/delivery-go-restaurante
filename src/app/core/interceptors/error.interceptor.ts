import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error) => {
      const status = Number(error?.status ?? 0);
      const bodyMessage = String(
        error?.error?.message ?? error?.error?.error ?? ''
      )
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const isAuthRequest = req.url.includes('/auth/');
      const isSessionExpired429 =
        status === 429 &&
        /(sesion|session).*(finalizada|expirada|vencida)|token.*expir|too many sessions|demasiadas sesiones/.test(
          bodyMessage
        );
      const mustForceLogin =
        !isAuthRequest &&
        (status === 401 ||
          status === 403 ||
          status === 419 ||
          status === 440 ||
          isSessionExpired429);

      if (mustForceLogin) {
        authService.clearSession();
        router.navigate(['/login'], {
          queryParams: { sessionExpired: '1' },
          replaceUrl: true,
        });
      }

      return throwError(() => error);
    })
  );
};
