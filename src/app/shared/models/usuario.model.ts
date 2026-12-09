// Modelos que coinciden con los DTOs del backend (OpenAPI de Triplan).

/** UsuarioDto del backend. */
export interface UsuarioDto {
  /** Nombre visible del usuario. */
  nombre?: string;
  email: string;
  /** Solo se ENVÍA al backend (writeOnly en el OpenAPI); nunca llega en las respuestas. */
  password?: string;
  avatar?: string;
  /** Fecha ISO 8601 (date-time). */
  fechaRegistro?: string;
  /** Código de verificación de email (solo en el alta). */
  codigo?: string;
}

/** LoginRequestDto del backend. */
export interface LoginRequestDto {
  email: string;
  password: string;
}

/** Respuesta del login: token JWT + datos básicos del usuario. */
export interface AuthResponseDto {
  token: string;
  email: string;
  nombre?: string;
  avatar?: string;
}
