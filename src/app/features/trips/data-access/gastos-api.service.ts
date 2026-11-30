import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiEndpoints } from '../../../core/http/api.config';
import { Gasto } from '../models/expense.model';

/** Acceso a los gastos de un viaje. */
@Injectable({ providedIn: 'root' })
export class GastosApiService {
  private readonly http = inject(HttpClient);

  listar(nombreViaje: string, creadorEmail: string): Observable<Gasto[]> {
    return this.http.get<Gasto[]>(ApiEndpoints.gastos(nombreViaje, creadorEmail));
  }

  crear(nombreViaje: string, creadorEmail: string, gasto: Gasto): Observable<unknown> {
    return this.http.post(ApiEndpoints.gastos(nombreViaje, creadorEmail), gasto);
  }

  eliminar(nombreViaje: string, creadorEmail: string, id: number): Observable<unknown> {
    return this.http.delete(ApiEndpoints.gasto(nombreViaje, creadorEmail, id));
  }
}
