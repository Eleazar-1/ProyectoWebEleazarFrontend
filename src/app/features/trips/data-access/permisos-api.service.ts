import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { Permiso, Rol } from '../models/permission.model';

/** Acceso a los roles/permisos de los participantes de un viaje. */
@Injectable({ providedIn: 'root' })
export class PermisosApiService {
  private readonly http = inject(HttpClient);

  /** Rol del usuario que consulta en el viaje. */
  miRol(nombreViaje: string, creadorEmail: string, usuario: string): Observable<{ rol: Rol }> {
    const params = new HttpParams().set('usuario', usuario);
    return this.http.get<{ rol: Rol }>(ApiEndpoints.miRol(nombreViaje, creadorEmail), { params });
  }

  /** Lista de participantes con su rol (para el organizador). */
  listar(nombreViaje: string, creadorEmail: string): Observable<Permiso[]> {
    return this.http.get<Permiso[]>(ApiEndpoints.permisos(nombreViaje, creadorEmail));
  }

  /** El organizador fija el rol de un participante. */
  setRol(nombreViaje: string, creadorEmail: string, usuarioEmail: string, rol: Rol): Observable<unknown> {
    const params = new HttpParams().set('rol', rol);
    return this.http.put(ApiEndpoints.permiso(nombreViaje, creadorEmail, usuarioEmail), {}, { params });
  }
}
