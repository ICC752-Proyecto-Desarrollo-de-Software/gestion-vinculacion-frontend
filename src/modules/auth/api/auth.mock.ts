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

    async createStudentProfile(user) {
      await user.getIdToken();
      logger.debug("POST /auth/student/profile");
      await simulateLatency(500);
    },
  };
}
