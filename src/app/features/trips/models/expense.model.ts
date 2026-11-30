/** Gasto de un viaje (coincide con el DTO Gasto del backend). */
export interface Gasto {
  id?: number;
  concepto: string;
  cantidad: number;
  /** Fecha ISO (yyyy-MM-dd); el backend la trata como LocalDate. */
  fecha: string;
  categoria?: string;
  pagadoPor?: string;
  /** Emails de los viajeros que comparten este gasto (vacío = todos). */
  participantes?: string[];
}
