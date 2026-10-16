/**
 * Tipos de la sesión devuelta por el backend en `GET /auth/verify`.
 */

/** Roles disponibles en el sistema (espejo de `RoleEnum` del backend). */
export type UserRole = "coordinador" | "laborante";

/**
 * Información del usuario autenticada según el backend.
 *
 * @property email - Correo del usuario autenticado (dominio real de Firebase).
 * @property name - Nombre visible del usuario.
 * @property role - Rol calculado por dominio del correo (placeholder en el backend).
 * @property status - Estado de la cuenta; `null` mientras no exista persistencia.
 */
export interface AuthSession {
  email: string;
  name: string;
  role: UserRole;
  status: string | null;
}
