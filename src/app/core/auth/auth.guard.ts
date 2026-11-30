import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  // En SSR no hay sessionStorage: no bloqueamos en el servidor para no rebotar
  // a /login a un usuario que sí tiene sesión. El cliente re-evalúa el guard
  // tras la hidratación y redirige si realmente no hay sesión.
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return true;
  }
  return inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/login']);
};
