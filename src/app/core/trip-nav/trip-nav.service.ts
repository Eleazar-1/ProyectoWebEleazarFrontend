import { Injectable, signal } from '@angular/core';

export type SectionId = 'resumen' | 'itinerario' | 'gastos' | 'votaciones' | 'mapa' | 'reservas';

export interface Section {
  id: SectionId;
  icon: string;
  label: string;
  ready: boolean;
}

/**
 * Estado compartido de la navegación de secciones de un viaje.
 * Lo usa la página del viaje (para saber qué sección mostrar) y la barra
 * lateral del app-shell (para pintar los botones de sección incrustados en ella).
 */
@Injectable({ providedIn: 'root' })
export class TripNavService {
  readonly sections: Section[] = [
    { id: 'resumen', icon: '🏠', label: 'Resumen', ready: true },
    { id: 'itinerario', icon: '📅', label: 'Itinerario', ready: true },
    { id: 'gastos', icon: '💸', label: 'Gastos', ready: true },
    { id: 'votaciones', icon: '🗳️', label: 'Votaciones', ready: true },
  ];

  readonly tripName = signal('');
  readonly active = signal<SectionId>('resumen');
  readonly visible = signal(false);

  /** La página del viaje llama a esto al abrirse. */
  open(tripName: string): void {
    this.tripName.set(tripName);
    this.active.set('resumen');
    this.visible.set(true);
  }

  /** La página del viaje llama a esto al destruirse (salir del viaje). */
  close(): void {
    this.visible.set(false);
  }

  setActive(id: SectionId): void {
    this.active.set(id);
  }
}
