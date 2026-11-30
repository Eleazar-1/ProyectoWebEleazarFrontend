/** Rol de un participante en un viaje. */
export type Rol = 'ORGANIZADOR' | 'EDITOR' | 'VOTANTE' | 'NINGUNO';

export interface Permiso {
  email: string;
  nombre?: string;
  rol: Rol;
}
