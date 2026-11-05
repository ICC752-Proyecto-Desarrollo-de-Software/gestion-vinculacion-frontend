/**
 * Implementación simulada de la API de autenticación.
 *
 * No realiza peticiones reales. El ID token de Firebase sí se obtiene de verdad,
 * para que el flujo de login con Firebase se pruebe de punta a punta.
 *
 * Es una fábrica: no ejecuta nada al importarse.
 */

import { simulateLatency } from "@/lib/api/mock";
import { MOCK_SESSION_EMAIL, MOCK_SESSION_ROLE } from "@/lib/api/config";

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
      return {
        email: MOCK_SESSION_EMAIL,
        name: MOCK_SESSION_ROLE === "coordinador" ? "Ana Perez" : "Ana Laborante",
        role: MOCK_SESSION_ROLE,
      };
    },
  };
}