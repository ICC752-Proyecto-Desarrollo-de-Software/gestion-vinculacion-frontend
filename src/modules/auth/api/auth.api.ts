/**
 * Implementación real (HTTP) de la API de autenticación/onboarding.
 *
 * Usa `request` de `@/lib/api`, que nunca redirige a `/login`, por lo que es
 * seguro llamarla en medio del proceso de login/registro sin provocar bucles.
 */

import type { AuthSession } from "@/modules/auth/types/session";
import type { StaffProfileResponse } from "@/modules/auth/types/student-profile";

import type { AuthApi } from "./auth.types";
import { request } from "@/lib/api/http";
import { hasStatus, SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";

/**
 * Valida y normaliza la respuesta de `/auth/verify`.
 *
 * Tolerante a lo que el backend puede traer hoy:
 *  - `name` puede ser `null` (se normaliza a `""`; la UI cae al email como fallback).
 *  - `status` ya no viene en `UserResponse` → se omite.
 *  - `role` debe ser un rol conocido; sin él, la sesión no sirve.
 *
 * Si más adelante se suma zod, basta con reemplazar esta función por
 * `AuthSessionSchema.safeParse(data).success`.
 */
function toAuthSession(data: unknown): AuthSession | null {
  if (typeof data !== "object" || data === null) return null;
  const { email, name, role } = data as { email?: unknown; name?: unknown; role?: unknown };
  if (typeof email !== "string") return null;
  if (role !== "coordinador" && role !== "laborante") return null;
  return {
    email,
    name: typeof name === "string" ? name : "",
    role,
  };
}

export const authHttpApi: AuthApi = {
  async verifySession(user) {
    let data: unknown;

    try {
      data = await request<unknown>("/auth/verify", { user });
    } catch (error) {
      if (hasStatus(error, 401)) return null; // token inválido/expirado → sin sesión
      // 403 (dominio no autorizado, coordinador sin pre-registro, rol faltante) y
      // 5xx: se propaga para que la UI muestre el `detail` real del backend.
      throw error;
    }

    return toAuthSession(data);
  },

  async getMyStaffProfile(user) {
    // `GET /student-staff/me` responde 200 siempre: con perfil (status real)
    // o con `status: "sin_perfil"` si el laborante aún no registró.
    return await request<StaffProfileResponse>("/student-staff/me", {
      user,
      fallbackMessage: "No se pudo verificar tu estado",
    });
  },

  async createStaffProfile(user, profile) {
    return await request<StaffProfileResponse>("/student-staff/profile", {
      user,
      method: "POST",
      body: profile,
      errorMessages: { 403: SESSION_EXPIRED_MESSAGE },
      fallbackMessage: "No se pudo guardar el perfil",
    });
  },
};
