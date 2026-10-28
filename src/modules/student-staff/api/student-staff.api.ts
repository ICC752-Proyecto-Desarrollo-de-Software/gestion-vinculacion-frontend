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

  async getAllStaff(user, statuses) {
    // 1. Construir los parámetros de consulta (query params)
    const params = new URLSearchParams();
    
    if (statuses && statuses.length > 0) {
      // FastAPI espera un array con la misma clave: ?status=pendiente&status=aprobado
      statuses.forEach((status) => params.append("status", status));
    }

    const queryString = params.toString();
    const endpoint = queryString ? `/student-staff?${queryString}` : "/student-staff";

    // 2. Ejecutar la petición
    return await request<StaffProfileResponse[]>(endpoint, {
      user,
      // Dado que el backend usa `coordinator_guard`, es buena idea capturar el 403
      errorMessages: { 
        403: "No tienes permisos de coordinador para ver esta lista",
        401: SESSION_EXPIRED_MESSAGE 
      },
      fallbackMessage: "No se pudo cargar la lista de laborantes",
    });
  },

  async updateStaffStatus(user, staffId, status) {
    return await request<StaffProfileResponse>(`/student-staff/${staffId}/status`, {
      user,
      method: "PATCH",
      body: { status }, // Esto coincide con tu esquema StaffStatusUpdate de Pydantic
      errorMessages: {
        403: "No tienes permisos para modificar el estado de este laborante",
        404: "No se encontró el perfil del laborante",
      },
      fallbackMessage: `No se pudo cambiar el estado a ${status}`,
    });
  },
};
