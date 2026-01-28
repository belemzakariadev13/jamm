import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.getToken();
  let authReq = req;

  if (token) {
    authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(authReq).pipe(
    catchError((err: any) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        // Unauthorized - clear session and redirect to login
        // Mais seulement si on n'est pas déjà sur une page de login
        const currentUrl = router.url;
        if (!currentUrl.includes('/auth/login')) {
          auth.logout();
          router.navigate(['/auth/login']);
        }
      }
      return throwError(err);
    })
  );
};
