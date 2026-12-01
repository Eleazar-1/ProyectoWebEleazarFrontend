import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { Actividad } from '../models/activity.model';

/** Acceso a las actividades del itinerario de un viaje. */
@Injectable({ providedIn: 'root' })
export class ActividadesApiService {
  private readonly http = inject(HttpClient);

  listar(nombreViaje: string, creadorEmail: string): Observable<Actividad[]> {
    return this.http.get<Actividad[]>(ApiEndpoints.actividades(nombreViaje, creadorEmail));
  }

  crear(nombreViaje: string, creadorEmail: string, actividad: Actividad): Observable<unknown> {
    return this.http.post(ApiEndpoints.actividades(nombreViaje, creadorEmail), actividad);
  }

  actualizar(nombreViaje: string, creadorEmail: string, id: number, actividad: Actividad): Observable<unknown> {
    return this.http.put(ApiEndpoints.actividad(nombreViaje, creadorEmail, id), actividad);
  }

  eliminar(nombreViaje: string, creadorEmail: string, id: number): Observable<unknown> {
    return this.http.delete(ApiEndpoints.actividad(nombreViaje, creadorEmail, id));
  }
}
