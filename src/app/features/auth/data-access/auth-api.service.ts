import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthUser } from '../../../shared/models/user.model';
import { UsuarioDto } from '../../../shared/models/usuario.model';
import { AuthService } from '../../../core/auth/auth.service';
import { UsuarioApiService } from './usuario-api.service';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly usuarioApi = inject(UsuarioApiService);
  private readonly auth = inject(AuthService);

  /**
   * Login: POST /usuario/login. El backend devuelve el token JWT (que guardamos
   * para las siguientes peticiones) y los datos básicos del usuario.
   */
  login(email: string, password: string): Observable<AuthUser> {
    return this.usuarioApi.login({ email, password }).pipe(
      map((resp) => {
        this.auth.setToken(resp.token);
        return {
          name: resp.nombre?.trim() || nameFromEmail(resp.email),
          email: resp.email,
          avatar: resp.avatar,
        };
      }),
    );
  }

  /** Solicita el código de verificación de email (paso previo al registro). */
  solicitarCodigo(email: string): Observable<void> {
    return this.usuarioApi.solicitarCodigo(email);
  }

  /**
   * Registro: POST /usuario (con el código de verificación) y devuelve
   * los datos básicos para la sesión.
   */
  register(name: string, email: string, password: string, codigo: string): Observable<AuthUser> {
    const nuevo: UsuarioDto = { nombre: name, email, password, codigo };
    return this.usuarioApi.crear(nuevo).pipe(map(() => ({ name, email })));
  }
}

function nameFromEmail(email: string): string {
  return email
    .split('@')[0]
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
