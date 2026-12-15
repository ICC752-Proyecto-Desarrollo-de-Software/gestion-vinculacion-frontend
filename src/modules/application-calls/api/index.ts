import { USE_MOCK } from "@/lib/api/config";

import { applicationCallsHttpApi } from "./application-calls.api";
import { createApplicationCallsMockApi } from "./application-calls.mock";
import type { ApplicationCallsApi } from "./application-calls.types";

/**
 * API de convocatorias.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const applicationCallsApi: ApplicationCallsApi = USE_MOCK
  ? createApplicationCallsMockApi()
  : applicationCallsHttpApi;

export type {
  ActivitySummary,
  ApplicationCall,
  ApplicationCallDraft,
  ApplicationCallsApi,
  ApplyStatus,
  CallApplication,
  CallCounts,
  CallStatus,
  CreateApplicationCallInput,
  MyApplicationStatus,
} from "./application-calls.types";

export { countsFromApplicants, totalApplications } from "./application-calls.mapper";
