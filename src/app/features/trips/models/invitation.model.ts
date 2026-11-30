import { Viaje } from './trip.model';

/** Invitación pendiente tal como la devuelve el backend (InvitacionDto). */
export interface Invitacion {
  id: number;
  viaje: Viaje;
}
