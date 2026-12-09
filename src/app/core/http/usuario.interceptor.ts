import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../environments/environment';

/**
 * Autenticación de las peticiones a NUESTRO backend:
 *  - Añade la cabecera `Authorization: Bearer <token>` con el JWT de la sesión.
 *    No se añade a APIs externas (p. ej. el buscador de ciudades) para no filtrar el token.
 *  - Si el backend responde 401 (token caducado o inválido), cierra la sesión
 *    y lleva al login.
 */
export const usuarioInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const esBackend = req.url.startsWith(environment.apiUrl);

  const peticion =
    token && esBackend ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((err: HttpErrorResponse) => {
      // 401 en el backend (salvo en el propio login, que lo gestiona su pantalla)
      // significa sesión expirada: cerramos sesión y volvemos al login.
      if (err.status === 401 && esBackend && !req.url.includes('/usuario/login')) {
        auth.logout();
        router.navigateByUrl('/login');
      }
      return throwError(() => err);
    }),
  );
};
