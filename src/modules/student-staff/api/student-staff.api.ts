/**
 * Implementación real (HTTP) de la API de `student-staff`.
 *
 * Usa `request` de `@/lib/api`, que nunca redirige a `/login`, por lo que es
 * seguro llamarla en medio del proceso de login/registro sin provocar bucles.
 */

import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import type {
  AcademicScheduleResponse,
  AvailabilityCheckResponse,
} from "@/modules/student-staff/types/schedule";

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

  async checkStaffAvailability(user, payload) {
    return await request<AvailabilityCheckResponse>("/student-staff/availability/check", {
      user,
      method: "POST",
      body: payload,
      errorMessages: {
        403: "No tienes permisos para consultar la disponibilidad de laborantes",
        401: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudo verificar la disponibilidad de los laborantes",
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

  async uploadAvailability(user, file, year, semester, comments) {
    // Multipart: el endpoint declara year/semester/comments como Form(...) y el
    // archivo como File(...). `request` detecta el FormData y NO fija
    // Content-Type (lo pone el browser con su boundary).
    const formData = new FormData();
    formData.append("year", String(year));
    formData.append("semester", String(semester));
    if (comments) formData.append("comments", comments);
    formData.append("file", file);

    return await request<AcademicScheduleResponse>("/student-staff/availability/upload", {
      user,
      method: "POST",
      body: formData,
      errorMessages: {
        // El 400 de formato inválido y el 404 de "sin perfil" traen un `detail`
        // descriptivo del backend; solo se cubre la sesión expirada.
        403: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudo subir tu horario",
    });
  },

  async getMyAvailability(user, year, semester) {
    // El 404 ("sin horario para el periodo") es un caso normal: lo propaga
    // como ApiError con status 404 para que el caller lo trate como vacío.
    return await request<AcademicScheduleResponse>("/student-staff/availability", {
      user,
      query: { year, semester },
      fallbackMessage: "No se pudo cargar tu horario",
    });
  },

  async updateMyScheduleComment(user, year, semester, comment) {
    // PATCH exclusivo del comentario: no toca los bloques del horario.
    // El 404 significa que aún no hay planilla para el periodo (caso normal
    // que el caller muestra como "sube tu horario primero").
    return await request<AcademicScheduleResponse>("/student-staff/availability/comment", {
      user,
      method: "PATCH",
      query: { year, semester },
      body: { schedule_comments: comment },
      errorMessages: {
        404: "Aún no tienes un horario cargado para este periodo. Sube tu planilla para agregar un comentario.",
        403: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudo guardar tu comentario",
    });
  },

  async deleteMyScheduleComment(user, year, semester) {
    // DELETE deja `schedule_comments` en null y devuelve el horario actualizado.
    return await request<AcademicScheduleResponse>("/student-staff/availability/comment", {
      user,
      method: "DELETE",
      query: { year, semester },
      errorMessages: {
        404: "Aún no tienes un horario cargado para este periodo.",
        403: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudo eliminar tu comentario",
    });
  },

  async getStaffAvailabilityById(user, staffId, year, semester) {
    return await request<AcademicScheduleResponse>(`/student-staff/availability/staff/${staffId}`, {
      user,
      query: { year, semester },
      errorMessages: {
        403: "No tienes permisos para consultar el horario de este laborante",
        401: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudo cargar el horario del laborante",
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
