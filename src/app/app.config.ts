import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { usuarioInterceptor } from './core/http/usuario.interceptor';

registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideClientHydration(),
    // withFetch() es necesario porque el proyecto usa SSR/hidratación.
    // El interceptor añade la cabecera X-Usuario para el control de permisos del backend.
    provideHttpClient(withFetch(), withInterceptors([usuarioInterceptor])),
    // Fechas, horas y números en español en toda la app.
    { provide: LOCALE_ID, useValue: 'es' },
  ]
};
