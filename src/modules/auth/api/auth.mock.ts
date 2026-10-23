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
import { createLogger } from "@/lib/api/logger";
import {
  MOCK_DEGREES,
  MOCK_FACULTY_NAMES,
} from "@/modules/auth/types/degrees.mock";

const logger = createLogger("mock api");

export function createAuthMockApi(): AuthApi {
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

      // Estado simulado de un laborante que AÚN NO registró su perfil,
      // para poder recorrer el onboarding en modo mock. Cambiar a
      // "pendiente" (y agregar rut/matrícula) para simular a alguien
      // que ya completó el proceso.
      return {
        user_email: "ana.perez@ufromail.cl",
        status: "sin_perfil",
      };
    },

    async createStaffProfile(user, profile) {
      await user.getIdToken();
      logger.debug("POST /student-staff/profile → 201");
      await simulateLatency(500);

      // Respuesta igual a la del backend real (StaffProfileResponse),
      // con la carrera resuelta desde el catálogo mock.
      const degree = MOCK_DEGREES.find((d) => d.id_degree === profile.id_degree);
      return {
        id_staff: 1,
        user_email: "ana.perez@ufromail.cl",
        user_name: "Ana",
        user_lastname: "Perez",
        user_phone: profile.phone ?? null,
        status: "pendiente",
        rut: profile.rut,
        birth_date: profile.birth_date,
        enrollment_number: profile.enrollment_number,
        degree: degree
          ? {
              id_degree: degree.id_degree,
              degree_name: degree.degree_name,
              faculty_alias: degree.faculty_alias,
              faculty_name: MOCK_FACULTY_NAMES[degree.faculty_alias],
            }
          : null,
      };
    },
  };
}
