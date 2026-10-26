/**
 * Tipos de la sesión devuelta por el backend en `GET /auth/verify`.
 */

/** Roles disponibles en el sistema (espejo de `RoleEnum` del backend). */
export type UserRole = "coordinador" | "laborante";

/** Estado del perfil de un laborante. */
export type StudentProfileStatus =
  | "sin_perfil"
  | "pendiente"
  | "aprobado"
  | "rechazado";

/**
 * Información del usuario autenticada según el backend.
 *
 * @property email - Correo del usuario autenticado (dominio real de Firebase).
 * @property name - Nombre visible del usuario; `""` si el backend no trae nombre.
 * @property role - Rol calculado por dominio del correo (placeholder en el backend).
 * @property status - Reservado para el estado de la cuenta. `GET /auth/verify`
 *   **no lo envía hoy** (`UserResponse` solo trae `email`, `name`, `role`).
 */
export interface AuthSession {
  email: string;
  name: string;
  role: UserRole;
  status?: string | null;
}
