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
 * `GET /auth/verify` (`UserResponse`) solo trae `email`, `name` y `role`:
 * **no** incluye el estado del perfil del laborante. Ese dato se consulta en
 * `GET /student-staff/me` (`useStaffProfileCheck` / `StaffStatusProvider`);
 * declararlo aquí daba lugar a `if (session.status === …)` que nunca se
 * cumplían (código muerto), por eso no existe en este tipo.
 *
 * @property email - Correo del usuario autenticado (dominio real de Firebase).
 * @property name - Nombre visible del usuario; `""` si el backend no trae nombre.
 * @property role - Rol calculado por dominio del correo (placeholder en el backend).
 */
export interface AuthSession {
  email: string;
  name: string;
  role: UserRole;
}
