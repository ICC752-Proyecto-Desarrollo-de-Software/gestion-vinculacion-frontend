/**
 * Implementación simulada de la API de `student-staff`.
 *
 * No realiza peticiones reales. El ID token de Firebase sí se obtiene de verdad,
 * para que el flujo de login con Firebase se pruebe de punta a punta.
 *
 * Es una fábrica: no ejecuta nada al importarse.
 */

import { ApiError } from "@/lib/api/errors";
import { simulateLatency } from "@/lib/api/mock";

import type { StudentStaffApi } from "./student-staff.types";
import { createLogger } from "@/lib/api/logger";
import { MOCK_DEGREES } from "@/modules/academics/api/academic.mock";
import type { StaffProfileResponse } from "../types/student-profile";

const logger = createLogger("mock api");

export function createStudentStaffMockApi(): StudentStaffApi {
  /** Perfiles simulados del listado del coordinador. */
  const staffStore: StaffProfileResponse[] = [
    {
      id_staff: 10,
      user_email: "pendiente.uno@ufromail.cl",
      user_name: "Pendiente",
      user_lastname: "Uno",
      status: "pendiente",
      rut: "20.000.001-0",
      degree: null,
    },
    {
      id_staff: 11,
      user_email: "pendiente.dos@ufromail.cl",
      user_name: "Pendiente",
      user_lastname: "Dos",
      status: "pendiente",
      rut: "20.000.002-8",
      degree: null,
    },
  ];

  return {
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
              faculty_name: degree.faculty_name,
            }
          : null,
      };
    },

    async getAllStaff(user, statuses) {
      await user.getIdToken();
      logger.debug("GET /student-staff/");
      await simulateLatency(300);

      return statuses && statuses.length > 0
        ? staffStore.filter((s) => statuses.includes(s.status))
        : [...staffStore];
    },

    async updateStaffStatus(user, staffId, status) {
      await user.getIdToken();
      logger.debug(`PATCH /student-staff/${staffId}/status`);
      await simulateLatency(300);

      const profile = staffStore.find((s) => s.id_staff === staffId);
      if (!profile) {
        throw new ApiError(404, "No se encontró el perfil del laborante");
      }
      profile.status = status;
      return { ...profile };
    },
  };
}
