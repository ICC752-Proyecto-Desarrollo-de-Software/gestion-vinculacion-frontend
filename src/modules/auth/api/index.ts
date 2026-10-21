import { USE_MOCK } from "@/lib/api/config";

import { authHttpApi } from "./auth.api";
import { createAuthMockApi } from "./auth.mock";
import type { AuthApi } from "./auth.types";

/**
 * API de autenticación/onboarding.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const authApi: AuthApi = USE_MOCK ? createAuthMockApi() : authHttpApi;

export type { AuthApi } from "./auth.types";
