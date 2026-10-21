import { USE_MOCK } from "@/lib/api/config";

import { studentStatusHttpApi } from "./student-status.api";
import { createStudentStatusMockApi } from "./student-status.mock";
import type { StudentStatus, StudentStatusApi } from "./student-status.types";

/**
 * API para cambiar el estado de un laborante.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const studentStatusApi: StudentStatusApi = USE_MOCK
  ? createStudentStatusMockApi()
  : studentStatusHttpApi;

export type { StudentStatus, StudentStatusApi } from "./student-status.types";
