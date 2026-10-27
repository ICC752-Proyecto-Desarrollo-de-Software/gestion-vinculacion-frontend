/**
 * Implementación real (HTTP) de la API de `student-staff`.
 *
 * Usa `request` de `@/lib/api`, que nunca redirige a `/login`, por lo que es
 * seguro llamarla en medio del proceso de login/registro sin provocar bucles.
 */

import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";

import type { StudentStaffApi } from "./student-staff.types";
import { request } from "@/lib/api/http";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";

export const studentStaffHttpApi: StudentStaffApi = {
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
