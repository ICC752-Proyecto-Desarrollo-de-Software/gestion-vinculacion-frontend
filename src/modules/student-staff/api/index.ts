import { USE_MOCK } from "@/lib/api/config";

import { studentStaffHttpApi } from "./student-staff.api";
import { createStudentStaffMockApi } from "./student-staff.mock";
import type { StudentStaffApi } from "./student-staff.types";

/**
 * API del módulo `student-staff` (perfil del laborante).
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const studentStaffApi: StudentStaffApi = USE_MOCK
  ? createStudentStaffMockApi()
  : studentStaffHttpApi;

export type { StudentStaffApi } from "./student-staff.types";
