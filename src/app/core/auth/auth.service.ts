import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthUser } from '../../shared/models/user.model';

const STORAGE_KEY = 'triplyUser';
const TOKEN_KEY = 'triplyToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly userSignal = signal<AuthUser | null>(this.readSession());
  private readonly tokenSignal = signal<string | null>(this.readToken());

  readonly user = this.userSignal.asReadonly();
  readonly token = this.tokenSignal.asReadonly();
  // Se considera autenticado solo si hay usuario y token (si el token caduca,
  // la primera llamada al API devuelve 401 y se cierra la sesión).
  readonly isAuthenticated = computed(() => this.userSignal() !== null && this.tokenSignal() !== null);

  setSession(user: AuthUser): void {
    this.userSignal.set(user);
    if (this.isBrowser) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    }
  }

  /** Guarda el token JWT recibido en el login. */
  setToken(token: string): void {
    this.tokenSignal.set(token);
    if (this.isBrowser) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }

  logout(): void {
    this.userSignal.set(null);
    this.tokenSignal.set(null);
    if (this.isBrowser) {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  private readSession(): AuthUser | null {
    if (!this.isBrowser) {
      return null;
    }
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }

  private readToken(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    return sessionStorage.getItem(TOKEN_KEY);
  }
}
