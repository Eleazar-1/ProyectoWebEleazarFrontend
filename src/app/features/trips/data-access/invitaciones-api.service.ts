import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { Invitacion } from '../models/invitation.model';

/** Acceso a las invitaciones de viaje del backend. */
@Injectable({ providedIn: 'root' })
export class InvitacionesApiService {
  private readonly http = inject(HttpClient);

  /** El organizador invita a una lista de correos a su viaje. */
  invitar(nombreViaje: string, creadorEmail: string, emails: string[]): Observable<unknown> {
    return this.http.post(ApiEndpoints.invitar(nombreViaje, creadorEmail), emails);
  }

  /** Invitaciones pendientes del usuario. */
  getInvitaciones(email: string): Observable<Invitacion[]> {
    return this.http.get<Invitacion[]>(ApiEndpoints.invitaciones(email));
  }

  /** Acepta una invitación (el usuario pasa a participante). */
  aceptar(email: string, id: number): Observable<unknown> {
    return this.http.put(ApiEndpoints.aceptarInvitacion(email, id), {});
  }

  /** Deniega una invitación. */
  rechazar(email: string, id: number): Observable<unknown> {
    return this.http.delete(ApiEndpoints.rechazarInvitacion(email, id));
  }
}
