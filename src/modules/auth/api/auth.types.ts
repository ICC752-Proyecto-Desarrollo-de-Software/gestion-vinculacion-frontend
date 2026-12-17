import type { User } from "firebase/auth";

import type { AuthSession } from "@/modules/auth/types/session";

/**
 * Contrato de la API de autenticación.
 * Lo implementan `auth.api.ts` (backend real) y `auth.mock.ts` (simulado).
 *
 * Lo relacionado con el perfil del laborante (onboarding, historial,
 * constancias) vive en `@/modules/student-staff/api`.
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
}
