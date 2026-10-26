import type { User } from "firebase/auth";

import type { AuthSession } from "@/modules/auth/types/session";
import type {
  StaffProfileCreate,
  StaffProfileResponse,
} from "@/modules/auth/types/student-profile";

/**
 * Contrato de la API de autenticación/onboarding.
 * Lo implementan `auth.api.ts` (backend real) y `auth.mock.ts` (simulado).
 */
export interface AuthApi {
  /**
   * Pide al backend que valide el ID token y devuelve la sesión del usuario.
   *
   * @returns La `AuthSession` si el backend acepta el token; `null` si lo rechaza (401).
   * @throws {ApiError} 403 (dominio no autorizado, coordinador sin pre-registro,
   *   rol faltante) y errores de servidor: se propaga con el `detail` del backend.
   * @throws {Error} Si la respuesta no tiene la forma esperada.
   *
   * @example
   * const session = await authApi.verifySession(firebaseUser);
   * if (!session) await signOut(auth);
   */
  verifySession(user: User): Promise<AuthSession | null>;

  /**
   * Consulta si el laborante autenticado ya tiene perfil de registro.
   *
   * Se llama antes de mostrar el onboarding para no pedirle el formulario
   * a quien ya completó el proceso.
   *
   * @returns El perfil con su estado; `status: "sin_perfil"` si aún no registró.
   * @throws {ApiError} Si la red o el backend fallan (el caller decide el fallback).
   *
   * @example
   * const me = await authApi.getMyStaffProfile(user);
   * router.replace(routeForStaffStatus(me.status)); // /paso-1 | /status | /
   */
  getMyStaffProfile(user: User): Promise<StaffProfileResponse>;

  /**
   * Registra el perfil del laborante al terminar el onboarding (pasos 1 y 2).
   *
   * @returns El perfil creado (`StaffProfileResponse`, estado `"pendiente"`).
   * @throws {ApiError} Con un mensaje apto para la UI si el backend rechaza o falla la red.
   *
   * @example
   * const created = await authApi.createStaffProfile(user, profile);
   * console.log(created.status); // "pendiente"
   */
  createStaffProfile(
    user: User,
    profile: StaffProfileCreate,
  ): Promise<StaffProfileResponse>;
}
