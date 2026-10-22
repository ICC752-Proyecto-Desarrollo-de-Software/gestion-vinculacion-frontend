/**
 * Implementación simulada de la API de autenticación/onboarding.
 *
 * Para testing rápido, el mock usa un estado en memoria. Cada recarga reinicia
 * el flujo a `sin_perfil`, lo que hace más predecible probar:
 *  - sin_perfil → onboarding
 *  - createStudentProfile() → pendiente
 *  - luego se puede cambiar manualmente a rechazado o aprobado
 */

import { simulateLatency } from "@/lib/api/mock";

import type { AuthApi } from "./auth.types";
import { createLogger } from "@/lib/api/logger";
import type { StudentProfileStatus } from "@/modules/auth/types/session";

const logger = createLogger("mock api");

export let mockProfileStatus: StudentProfileStatus = "pendiente";

export function setMockProfileStatus(status: StudentProfileStatus) {
  mockProfileStatus = status;
}

export function createAuthMockApi(): AuthApi {
  return {
    async verifySession(user) {
      await user.getIdToken();
      logger.debug("GET /auth/verify");
      await simulateLatency(500);

      return {
        email: "tu-correo@ufromail.cl",
        name: "Usuario Mock",
        role: "laborante",
        status: mockProfileStatus,
      };
    },

    async createStudentProfile(user) {
      await user.getIdToken();
      logger.debug("POST /auth/student/profile");
      await simulateLatency(500);

      mockProfileStatus = "pendiente";
      return "pendiente";
    },
  };
}
