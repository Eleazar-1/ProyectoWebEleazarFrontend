import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { AuthResponseDto, LoginRequestDto, UsuarioDto } from '../../../shared/models/usuario.model';

/** Acceso al usuario-controller del backend. */
@Injectable({ providedIn: 'root' })
export class UsuarioApiService {
  private readonly http = inject(HttpClient);

  /** GET /usuario */
  getAll(): Observable<UsuarioDto[]> {
    return this.http.get<UsuarioDto[]>(ApiEndpoints.usuarios);
  }

  /** GET /usuario/{email} */
  getByEmail(email: string): Observable<UsuarioDto> {
    return this.http.get<UsuarioDto>(ApiEndpoints.usuario(email));
  }

  /** POST /usuario */
  crear(usuario: UsuarioDto): Observable<unknown> {
    return this.http.post(ApiEndpoints.usuarios, usuario);
  }

  /** PUT /usuario/{email} */
  actualizar(email: string, usuario: UsuarioDto): Observable<unknown> {
    return this.http.put(ApiEndpoints.usuario(email), usuario);
  }

  /** DELETE /usuario/{email} */
  eliminar(email: string): Observable<unknown> {
    return this.http.delete(ApiEndpoints.usuario(email));
  }

  /** POST /usuario/login (devuelve el token JWT y los datos del usuario). */
  login(credenciales: LoginRequestDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(ApiEndpoints.login, credenciales);
  }

  /** POST /usuario/codigo?email=... (envía el código de verificación al correo). */
  solicitarCodigo(email: string): Observable<void> {
    const params = new HttpParams().set('email', email);
    return this.http.post<void>(ApiEndpoints.codigoVerificacion, null, { params });
  }
}
