import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

/** Ciudad sugerida por el buscador. */
export interface Ciudad {
  nombre: string;
  pais: string;
  region?: string;
  /** Lo que se GUARDA como destino: "Ciudad, País" (p. ej. "Lisboa, Portugal"). */
  value: string;
  /** Lo que se MUESTRA en la lista; incluye la región para desambiguar. */
  display: string;
}

interface GeoResult {
  name: string;
  country?: string;
  admin1?: string;
}

interface GeoResponse {
  results?: GeoResult[];
}

/**
 * Búsqueda de ciudades con la API de geocoding de Open-Meteo.
 * Gratuita, sin API key y con CORS habilitado.
 */
@Injectable({ providedIn: 'root' })
export class CitiesApiService {
  private readonly http = inject(HttpClient);
  private readonly url = 'https://geocoding-api.open-meteo.com/v1/search';

  buscar(query: string): Observable<Ciudad[]> {
    const params = { name: query, count: '6', language: 'es', format: 'json' };
    return this.http
      .get<GeoResponse>(this.url, { params })
      .pipe(map((res) => (res.results ?? []).map(toCiudad)));
  }
}

function toCiudad(r: GeoResult): Ciudad {
  const region = r.admin1 && r.admin1 !== r.name ? r.admin1 : undefined;
  const value = [r.name, r.country].filter(Boolean).join(', ');
  const display = [r.name, region, r.country].filter(Boolean).join(', ');
  return { nombre: r.name, pais: r.country ?? '', region, value, display };
}
