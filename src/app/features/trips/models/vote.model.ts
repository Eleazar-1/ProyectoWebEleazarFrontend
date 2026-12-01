/** Votación (propuesta de actividad votable) — coincide con el DTO Votacion del backend. */
export interface Votacion {
  id?: number;
  titulo: string;
  descripcion?: string;
  fecha: string;
  hora?: string;
  ubicacion?: string;
  categoria?: string;
  coste?: number;
  creadoPor?: string;
  // Solo lectura (vienen del backend al listar):
  votosAFavor?: number;
  votosEnContra?: number;
  /** Voto del usuario actual: null = no ha votado; true/false = a favor/en contra. */
  miVoto?: boolean | null;
}
