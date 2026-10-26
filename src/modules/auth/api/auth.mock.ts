/**
 * Implementación simulada de la API de autenticación/onboarding.
 *
 * No realiza peticiones reales. El ID token de Firebase sí se obtiene de verdad,
 * para que el flujo de login con Firebase se pruebe de punta a punta.
 *
 * Es una fábrica: no ejecuta nada al importarse.
 */

import { simulateLatency } from "@/lib/api/mock";

import type { AuthApi } from "./auth.types";
import type { StaffProfileStatus } from "../types/student-profile";
import { createLogger } from "@/lib/api/logger";
import {
  MOCK_DEGREES,
} from "@/modules/academics/api/academic.mock";

const logger = createLogger("mock api");

export function createAuthMockApi(): AuthApi {
  // Estado simulado del perfil del laborante: nace en "sin_perfil" y pasa a
  // "pendiente" cuando se crea el perfil en el paso 3, para poder recorrer el
  // flujo completo (formulario → /status) sin backend real. Cambiar a
  // "aprobado" o "rechazado" (o actualizarlo tras crear) simula las resoluciones.
  let staffStatus: StaffProfileStatus = "sin_perfil";

  return {
    async verifySession(user) {
      await user.getIdToken();
      logger.debug("GET /auth/verify");
      await simulateLatency(500);

      // Payload igual al del backend real (UserResponse no envía `status`).
      // Cambia el email para probar el rechazo.
      return {
        email: "ana.perez@ufromail.cl",
        name: "Ana Perez",
        role: "coordinador",
      };
    },

    async getMyStaffProfile(user) {
      await user.getIdToken();
      logger.debug("GET /student-staff/me");
      await simulateLatency(300);

      return {
        user_email: "ana.perez@ufromail.cl",
        status: staffStatus,
      };
    },

    async createStaffProfile(user, profile) {
      await user.getIdToken();
      logger.debug("POST /student-staff/profile → 201");
      await simulateLatency(500);

      // Respuesta igual a la del backend real (StaffProfileResponse),
      // con la carrera resuelta desde el catálogo mock.
      const degree = MOCK_DEGREES.find((d) => d.id_degree === profile.id_degree);
      staffStatus = "pendiente"; // El perfil creado nace pendiente de revisión
      return {
        id_staff: 1,
        user_email: "ana.perez@ufromail.cl",
        user_name: "Ana",
        user_lastname: "Perez",
        user_phone: profile.phone ?? null,
        status: staffStatus,
        rut: profile.rut,
        birth_date: profile.birth_date,
        enrollment_number: profile.enrollment_number,
        degree: degree
          ? {
              id_degree: degree.id_degree,
              degree_name: degree.degree_name,
              faculty_alias: degree.faculty_alias,
              faculty_name: degree.faculty_name,
            }
          : null,
      };
    },
  };
}