import type { User } from "firebase/auth";

import type { AuthSession } from "@/modules/auth/types/session";
import type { StudentProfile } from "@/modules/auth/types/student-profile";

/**
 * Contrato de la API de autenticación/onboarding.
 * Lo implementan `auth.api.ts` (backend real) y `auth.mock.ts` (simulado).
 */
export interface AuthApi {
  /**
   * Pide al backend que valide el ID token y devuelve la sesión del usuario.
   *
   * @returns La `AuthSession` si el backend aceptó el token; `null` si lo rechazó (401/403).
   * @throws {ApiError} Si falla la red o el servidor responde con otro error.
   * @throws {Error} Si la respuesta no tiene la forma esperada.
   *
   * @example
   * const session = await authApi.verifySession(firebaseUser);
   * if (!session) await signOut(auth);
   */
  verifySession(user: User): Promise<AuthSession | null>;

  /**
   * Envía el perfil del laborante al terminar el onboarding (pasos 1 y 2).
   *
   * @throws {ApiError} Con un mensaje apto para la UI si el backend rechaza o falla la red.
   *
   * @example
   * await authApi.createStudentProfile(user, profile);
   * router.replace("/");
   */
  createStudentProfile(user: User, profile: StudentProfile): Promise<void>;
}
