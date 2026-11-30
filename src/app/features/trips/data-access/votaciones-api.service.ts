import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { Votacion } from '../models/vote.model';

/** Acceso a las votaciones de un viaje. */
@Injectable({ providedIn: 'root' })
export class VotacionesApiService {
  private readonly http = inject(HttpClient);

  listar(nombreViaje: string, creadorEmail: string, votante: string): Observable<Votacion[]> {
    const params = new HttpParams().set('votante', votante);
    return this.http.get<Votacion[]>(ApiEndpoints.votaciones(nombreViaje, creadorEmail), { params });
  }

  crear(nombreViaje: string, creadorEmail: string, votacion: Votacion): Observable<unknown> {
    return this.http.post(ApiEndpoints.votaciones(nombreViaje, creadorEmail), votacion);
  }

  votar(nombreViaje: string, creadorEmail: string, id: number, votante: string, aFavor: boolean): Observable<unknown> {
    const params = new HttpParams().set('votante', votante).set('aFavor', aFavor);
    return this.http.post(ApiEndpoints.votar(nombreViaje, creadorEmail, id), {}, { params });
  }

  convertir(nombreViaje: string, creadorEmail: string, id: number): Observable<unknown> {
    return this.http.post(ApiEndpoints.convertirVotacion(nombreViaje, creadorEmail, id), {});
  }

  eliminar(nombreViaje: string, creadorEmail: string, id: number): Observable<unknown> {
    return this.http.delete(ApiEndpoints.votacion(nombreViaje, creadorEmail, id));
  }
}
