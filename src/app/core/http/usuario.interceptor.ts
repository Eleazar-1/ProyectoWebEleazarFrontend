import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../environments/environment';

/**
 * Añade la cabecera `X-Usuario` (email de la sesión) a las peticiones a NUESTRO backend,
 * para que este pueda comprobar los permisos del usuario. No se añade a APIs externas
 * (p. ej. el buscador de ciudades) para no filtrar el email del usuario.
 */
export const usuarioInterceptor: HttpInterceptorFn = (req, next) => {
  const email = inject(AuthService).user()?.email;
  if (email && req.url.startsWith(environment.apiUrl)) {
    req = req.clone({ setHeaders: { 'X-Usuario': email } });
  }
  return next(req);
};
