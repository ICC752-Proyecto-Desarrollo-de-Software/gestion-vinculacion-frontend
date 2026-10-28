/**
 * Reglas de enrutamiento del laborante según el estado de su perfil.
 *
 * El estado real vive en `GET /student-staff/me` (no en la sesión: `GET
 * /auth/verify` no envía `status`), así que todos los consumidores deben
 * usar el resultado de `useStaffProfileCheck` y esta función para decidir
 * a dónde va cada laborante:
 *
 *  - `sin_perfil`  → formulario (`/paso-1`).
 *  - `pendiente`   → vista de estado (`/status`).
 *  - `rechazado`   → vista de estado (`/status`).
 *  - `aprobado`    → dashboard (`/`).
 *
 * Lo usan `AuthGuard` (rutas protegidas) y `LoginForm` (tras iniciar sesión).
 */

import { StaffProfileStatus } from "../student-staff/types/student-profile";


/** Ruta de destino para cada estado posible del perfil del laborante. */
export const ROUTE_BY_STAFF_STATUS: Record<StaffProfileStatus, string> = {
  sin_perfil: "/paso-1",
  pendiente: "/status",
  rechazado: "/status",
  aprobado: "/",
};

/**
 * Devuelve la ruta que le corresponde al laborante según su estado.
 *
 * @param status - Estado devuelto por `GET /student-staff/me`.
 * @returns Ruta absoluta donde debe quedar el laborante.
 *
 * @example
 * router.replace(routeForStaffStatus(profileStatus));
 */
export function routeForStaffStatus(status: StaffProfileStatus): string {
  return ROUTE_BY_STAFF_STATUS[status];
}

/** Prefijo de las rutas del formulario (`/paso-1`, `/paso-2`, `/paso-3`). */
const ONBOARDING_PREFIX = "/paso-";

/** `true` si la ruta pertenece al formulario de registro (cualquier paso). */
export function isOnboardingPath(pathname: string): boolean {
  return pathname.startsWith(ONBOARDING_PREFIX);
}

/** Ruta de la vista "en revisión" / "rechazado". */
const STATUS_PATH = "/status";

/**
 * Decide si hay que redirigir de `pathname` hacia `target`.
 *
 *  - `aprobado` (target `/`): el dashboard completo es su área permitida;
 *    solo se lo expulsa del onboarding (`/paso-*`) y de `/status`.
 *  - `sin_perfil` apunta a `/paso-1`, pero el formulario son varios pasos:
 *    estar en `/paso-2` o `/paso-3` también es "estar en la ruta correcta",
 *    así que esos casos no cuentan como desvío.
 *
 * @param target - Ruta que le corresponde según el estado del perfil.
 * @param pathname - Ruta actual.
 */
export function shouldRedirect(target: string, pathname: string): boolean {
  if (target === pathname) return false;
  // `aprobado`: puede recorrer el dashboard libre; la expulsión del
  // onboarding la hace el `AuthGuard` del layout `(onboarding)`.
  if (target === "/") {
    return isOnboardingPath(pathname) || pathname === STATUS_PATH;
  }
  return !(isOnboardingPath(target) && isOnboardingPath(pathname));
}
