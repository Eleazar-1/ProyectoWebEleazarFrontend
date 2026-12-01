/** Actividad del itinerario (coincide con el DTO Actividad del backend). */
export interface Actividad {
  id?: number;
  titulo: string;
  descripcion?: string;
  /** Fecha ISO (yyyy-MM-dd). */
  fecha: string;
  /** Hora "HH:mm" (opcional). */
  hora?: string;
  ubicacion?: string;
  categoria?: string;
  /** Coste total de la actividad para el grupo (0 si es gratuita). */
  coste?: number;
  /** Nombre de quién creó la actividad. */
  creadoPor?: string;
  /** Emails de los viajeros que participan y comparten el coste (vacío = todos). */
  participantes?: string[];
}
