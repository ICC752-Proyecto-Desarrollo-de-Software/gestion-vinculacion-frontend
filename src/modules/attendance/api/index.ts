import { USE_MOCK } from "@/lib/api/config";

import { attendanceHttpApi } from "./attendance.api";
import { createAttendanceMockApi } from "./attendance.mock";
import type { AttendanceApi } from "./attendance.types";

/**
 * API de asistencia.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const attendanceApi: AttendanceApi = USE_MOCK
  ? createAttendanceMockApi()
  : attendanceHttpApi;

export type { AttendanceApi, GetAttendanceOptions } from "./attendance.types";
