import { environment } from '../../../environments/environment';

/** URL base del API; cambia automáticamente según el environment activo. */
export const API_BASE_URL = environment.apiUrl;

/**
 * Único lugar donde viven las rutas del backend (según el OpenAPI de Triplan).
 * Si una ruta cambia en el backend, se toca aquí y en ningún otro sitio.
 *
 * Los valores con `@` u otros caracteres se escapan con encodeURIComponent
 * para que el email se pueda usar sin problema en la ruta.
 */
export const ApiEndpoints = {
  // --- Usuarios (usuario-controller) ---
  /** GET lista / POST crear */
  usuarios: `${API_BASE_URL}/usuario`,
  /** GET por email / PUT actualizar / DELETE eliminar */
  usuario: (email: string) => `${API_BASE_URL}/usuario/${encodeURIComponent(email)}`,
  /** POST login */
  login: `${API_BASE_URL}/usuario/login`,
  /** POST solicitar código de verificación de email (?email=) */
  codigoVerificacion: `${API_BASE_URL}/usuario/codigo`,
  /** GET viajes de un usuario */
  viajesDeUsuario: (email: string) => `${API_BASE_URL}/usuario/${encodeURIComponent(email)}/viajes`,
  /** GET invitaciones pendientes de un usuario */
  invitaciones: (email: string) => `${API_BASE_URL}/usuario/${encodeURIComponent(email)}/invitaciones`,
  /** PUT aceptar invitación */
  aceptarInvitacion: (email: string, id: number) =>
    `${API_BASE_URL}/usuario/${encodeURIComponent(email)}/invitaciones/${id}/aceptar`,
  /** DELETE denegar invitación */
  rechazarInvitacion: (email: string, id: number) =>
    `${API_BASE_URL}/usuario/${encodeURIComponent(email)}/invitaciones/${id}`,

  // --- Viajes (viajes-controller) ---
  /** GET todos / POST crear */
  viajes: `${API_BASE_URL}/viaje`,
  /** PUT actualizar / DELETE eliminar (por idViaje) */
  viaje: (idViaje: string) => `${API_BASE_URL}/viaje/${encodeURIComponent(idViaje)}`,
  /** GET viajes por creador (mismo patrón /viaje/{x}, pero aquí x = email) */
  viajesPorCreador: (email: string) => `${API_BASE_URL}/viaje/${encodeURIComponent(email)}`,
  /** GET búsqueda por nombre+user (?nombre=&user=) */
  viajeConsulta: `${API_BASE_URL}/viaje/consulta`,
  /** GET participantes / POST añadir participantes */
  participantes: (idViaje: string, idUsuario: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(idViaje)}/${encodeURIComponent(idUsuario)}/participantes`,
  /** POST invitar (crea invitaciones pendientes) */
  invitar: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/invitar`,
  /** GET lista / POST crear gastos de un viaje */
  gastos: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/gastos`,
  /** DELETE un gasto concreto */
  gasto: (nombreViaje: string, creadorEmail: string, id: number) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/gastos/${id}`,
  /** GET lista / POST crear actividades del itinerario */
  actividades: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/actividades`,
  /** DELETE una actividad concreta */
  actividad: (nombreViaje: string, creadorEmail: string, id: number) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/actividades/${id}`,
  /** GET lista / POST crear votaciones */
  votaciones: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/votaciones`,
  /** DELETE una votación */
  votacion: (nombreViaje: string, creadorEmail: string, id: number) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/votaciones/${id}`,
  /** POST votar una votación */
  votar: (nombreViaje: string, creadorEmail: string, id: number) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/votaciones/${id}/votar`,
  /** POST convertir una votación en actividad */
  convertirVotacion: (nombreViaje: string, creadorEmail: string, id: number) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/votaciones/${id}/convertir`,
  /** GET rol del usuario que consulta en el viaje */
  miRol: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/mi-rol`,
  /** GET lista de participantes con su rol */
  permisos: (nombreViaje: string, creadorEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/permisos`,
  /** PUT fijar el rol de un participante */
  permiso: (nombreViaje: string, creadorEmail: string, usuarioEmail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(nombreViaje)}/${encodeURIComponent(creadorEmail)}/permisos/${encodeURIComponent(usuarioEmail)}`,
  /** DELETE quitar un participante concreto */
  participante: (idViaje: string, idUsuario: string, usermail: string) =>
    `${API_BASE_URL}/viaje/${encodeURIComponent(idViaje)}/${encodeURIComponent(idUsuario)}/participantes/${encodeURIComponent(usermail)}`,
} as const;
