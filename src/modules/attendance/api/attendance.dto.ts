/**
 * DTOs: forma exacta de los datos que envía/recibe el backend (FastAPI,
 * módulo `activities`, endpoints de asistencia).
 *
 * Son el contrato con el servidor y NO deben usarse en componentes: la UI
 * trabaja con `ActivityAttendance`. La conversión vive en `attendance.mapper.ts`.
 *
 * Endpoints reales:
 *  - GET   /api/activities/{activity_id}/attendance
 *  - PATCH /api/activities/{activity_id}/attendance
 *
 * `staff` es la fuente principal de la respuesta. `items` se mantiene como
 * alias/fallback porque algunas respuestas del backend lo incluyen.
 */

/** Fila de asistencia de un laborante (`ActivityAttendanceStaffResponse`). */
export interface AttendanceStaffDTO {
  id_staff: number;
  staff_name: string;
  staff_lastname?: string | null;
  staff_email: string;
  staff_rut?: string | null;
  /** `null` = pendiente; `true` = asistió; `false` = no asistió. */
  attended: boolean | null;
  attendance_at?: string | null;
  hours_worked?: number | null;
  /** Alias de `hours_worked`; se prefiere `hours_worked`. */
  worked_hours?: number | null;
  /** Campo propuesto en BE-01; hoy puede no existir. */
  observations?: string | null;
}

/** Respuesta de `GET /activities/{id}/attendance`. */
export interface ActivityAttendanceDTO {
  id_activity: string;
  total_assigned?: number;
  total_attended?: number;
  activity_duration_hours?: number;
  staff?: AttendanceStaffDTO[] | null;
  /** Alias de `staff`; se usa como fallback si `staff` viene vacío. */
  items?: AttendanceStaffDTO[] | null;
}

/** Una fila del body de `PATCH /activities/{id}/attendance`. */
export interface AttendanceUpdateItemDTO {
  id_staff: number;
  attended: boolean | null;
  /** Solo cuando el backend soporte horas editables (BE-02). */
  hours_worked?: number;
  /** Solo cuando el backend soporte observaciones (BE-01). */
  observations?: string;
}

/** Body completo del PATCH (siempre un objeto, nunca una lista suelta). */
export interface AttendanceUpdateDTO {
  items: AttendanceUpdateItemDTO[];
}

/** Respuesta de `PATCH /activities/{id}/attendance`. */
export interface AttendanceBatchUpdateDTO extends ActivityAttendanceDTO {
  updated_count?: number;
}
