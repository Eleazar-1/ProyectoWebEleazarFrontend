import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    // SSR bajo demanda: la app es dinámica (rutas con parámetros, datos del backend),
    // así que no tiene sentido prerenderizar estáticamente en el build.
    path: '**',
    renderMode: RenderMode.Server
  }
];
