import { USE_MOCK } from "@/lib/api/config";

import { academicHttpApi } from "./academic.api";
import { createAcademicMockApi } from "./academic.mock";
import type { AcademicApi } from "./academic.types";

/**
 * API del catálogo académico (facultades y carreras).
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const academicApi: AcademicApi = USE_MOCK
  ? createAcademicMockApi()
  : academicHttpApi;

export type { AcademicApi, Degree, Faculty } from "./academic.types";
