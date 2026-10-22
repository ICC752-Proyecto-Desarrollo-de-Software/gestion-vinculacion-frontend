/**
 * Implementación real (HTTP) de la API de autenticación/onboarding.
 *
 * Usa `request` de `@/lib/api`, que nunca redirige a `/login`, por lo que es
 * seguro llamarla en medio del proceso de login/registro sin provocar bucles.
 */

import type { AuthSession, StudentProfileStatus } from "@/modules/auth/types/session";

import type { AuthApi } from "./auth.types";
import { request } from "@/lib/api/http";
import { hasStatus, SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";

/**
 * Valida en runtime la respuesta de `/auth/verify`.
 *
 * Si más adelante se suma zod, basta con reemplazar esta función por
 * `AuthSessionSchema.safeParse(data).success`.
 */
function isAuthSession(data: unknown): data is AuthSession {
  if (typeof data !== "object" || data === null) return false;
  const { email, name, role, status } = data as {
    email?: unknown;
    name?: unknown;
    role?: unknown;
    status?: unknown;
  };

  const validStatus =
    status === null ||
    (typeof status === "string" &&
      ["sin_perfil", "pendiente", "aprobado", "rechazado"].includes(status));

  return (
    typeof email === "string" &&
    typeof name === "string" &&
    typeof role === "string" &&
    validStatus
  );
}

export const authHttpApi: AuthApi = {
  async verifySession(user) {
    let data: unknown;

    try {
      data = await request<unknown>("/auth/verify", { user });
    } catch (error) {
      if (hasStatus(error, 401, 403)) return null; // token rechazado
      throw error;
    }

    if (!isAuthSession(data)) {
      throw new Error("Respuesta inválida de /auth/verify");
    }
    return data;
  },

  async createStudentProfile(user, profile): Promise<StudentProfileStatus> {
    const response = await request<{ status: StudentProfileStatus }>("/auth/student-staff/profile", {
      user,
      method: "POST",
      body: profile,
      errorMessages: { 403: SESSION_EXPIRED_MESSAGE },
      fallbackMessage: "No se pudo guardar el perfil",
    });

    if (
      !response ||
      typeof response !== "object" ||
      typeof response.status !== "string" ||
      !["sin_perfil", "pendiente", "aprobado", "rechazado"].includes(response.status)
    ) {
      throw new Error("Respuesta inválida de /auth/student/profile");
    }

    return response.status;
  },
};
