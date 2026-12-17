/**
 * Tipos de dominio del registro de asistencia.
 *
 * La UI solo conoce estos tipos; los DTOs del backend quedan encapsulados en
 * `api/attendance.dto.ts` y se convierten con `api/attendance.mapper.ts`.
 */

import type { ActivityStatus } from "@/modules/activities/types/activity";

/** Estado de asistencia de un laborante en una actividad. */
export type AttendanceStatus = "pending" | "attended" | "absent";

/** Un laborante asignado a la actividad, con su asistencia registrada. */
export interface AttendanceRecord {
  idStaff: number;
  name: string;
  lastname?: string;
  email: string;
  rut?: string;
  status: AttendanceStatus;
  /** ISO 8601; solo existe cuando la asistencia ya fue registrada. */
  attendanceAt?: string;
  /** Horas trabajadas calculadas por el backend (o editables si BE-02 existe). */
  hoursWorked: number;
  /** Observaciones por laborante (BE-01; hoy el backend no las persiste). */
  observations?: string;
}

/** Asistencia completa de una actividad. */
export interface ActivityAttendance {
  activityId: string;
  totalAssigned: number;
  totalAttended: number;
  totalPending: number;
  /** Duración de la actividad en horas; base para calcular las horas trabajadas. */
  durationHours: number;
  records: AttendanceRecord[];
}

/** Cambio de asistencia que se envía al backend por lote. */
export interface AttendanceUpdate {
  idStaff: number;
  status: AttendanceStatus;
  /** Solo si BE-02 (horas editables) está disponible. */
  hoursWorked?: number;
  /** Solo si BE-01 (observaciones) está disponible. */
  observations?: string;
}

/** Valor editable de una fila mientras el modal está abierto. */
export interface AttendanceDraftValue {
  status: AttendanceStatus;
  hoursWorked: number;
  observations: string;
}

/**
 * Datos de la actividad que el panel conoce y puede pasar al modal.
 * Evita que el modal tenga que consultar la actividad solo para el encabezado.
 */
export interface AttendanceActivityMeta {
  title?: string;
  /** "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm". */
  start?: string;
  /** Mismo formato que `start`. */
  end?: string;
  location?: string;
  status?: ActivityStatus;
  /** Valor en CLP por hora de trabajo en la actividad, si corresponde. */
  hourlyPayment?: number;
}
