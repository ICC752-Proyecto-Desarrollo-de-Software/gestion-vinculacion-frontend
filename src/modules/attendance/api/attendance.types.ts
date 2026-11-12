import type { User } from "firebase/auth";

import type {
  ActivityAttendance,
  AttendanceUpdate,
} from "../types/attendance";

export interface GetAttendanceOptions {
  /** Permite cancelar la petición al cerrar el modal. */
  signal?: AbortSignal;
}

/**
 * Contrato de la API de asistencia.
 * Lo implementan `attendance.api.ts` (backend real) y `attendance.mock.ts`
 * (simulado). La UI solo conoce `ActivityAttendance`.
 */
export interface AttendanceApi {
  /** GET /activities/{id_activity}/attendance. */
  get(
    user: User,
    activityId: string,
    options?: GetAttendanceOptions,
  ): Promise<ActivityAttendance>;

  /**
   * PATCH /activities/{id_activity}/attendance.
   * Devuelve la respuesta completa para refrescar filas y totales sin una
   * segunda consulta.
   */
  update(
    user: User,
    activityId: string,
    updates: AttendanceUpdate[],
  ): Promise<ActivityAttendance>;
}
