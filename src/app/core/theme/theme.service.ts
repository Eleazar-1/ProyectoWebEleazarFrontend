import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const STORAGE_KEY = 'triplan-theme';

/** Tema claro/oscuro, aplicado con el atributo data-theme en <html> y persistido en el navegador. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly dark = signal(this.leerInicial());

  constructor() {
    this.aplicar(this.dark());
  }

  toggle(): void {
    this.dark.update((d) => !d);
    this.persistir();
    this.aplicar(this.dark());
  }

  /** Fuerza el tema claro sin cambiar la preferencia (para páginas que siempre van en claro, p. ej. login). */
  forzarClaro(): void {
    this.aplicar(false);
  }

  /** Vuelve a aplicar la preferencia guardada (al salir de esas páginas). */
  restaurarPreferencia(): void {
    this.aplicar(this.dark());
  }

  private leerInicial(): boolean {
    if (!this.isBrowser) {
      return false;
    }
    try {
      return localStorage.getItem(STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  }

  private persistir(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, this.dark() ? 'dark' : 'light');
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }

  private aplicar(dark: boolean): void {
    if (!this.isBrowser) {
      return;
    }
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
}
