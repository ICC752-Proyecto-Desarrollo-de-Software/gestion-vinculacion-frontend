/**
 * Mappers entre los DTOs del backend y el dominio de asistencia.
 *
 * Son funciones puras (sin red ni estado), por lo que son fáciles de testear.
 */

import type {
  ActivityAttendance,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUpdate,
} from "../types/attendance";
import type {
  ActivityAttendanceDTO,
  AttendanceStaffDTO,
  AttendanceUpdateDTO,
  AttendanceUpdateItemDTO,
} from "./attendance.dto";

/** Backend (`attended`) → dominio (`AttendanceStatus`). */
export function toAttendanceStatus(
  attended: boolean | null | undefined,
): AttendanceStatus {
  if (attended === true) return "attended";
  if (attended === false) return "absent";
  return "pending";
}

/** Dominio (`AttendanceStatus`) → backend (`attended`). */
export function toAttended(status: AttendanceStatus): boolean | null {
  if (status === "attended") return true;
  if (status === "absent") return false;
  return null;
}

function toFiniteNumber(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Fila del backend → `AttendanceRecord`. */
export function toAttendanceRecord(dto: AttendanceStaffDTO): AttendanceRecord {
  return {
    idStaff: dto.id_staff,
    name: dto.staff_name || "Laborante",
    lastname: dto.staff_lastname ?? undefined,
    email: dto.staff_email,
    rut: dto.staff_rut ?? undefined,
    status: toAttendanceStatus(dto.attended),
    attendanceAt: dto.attendance_at ?? undefined,
    hoursWorked: toFiniteNumber(dto.hours_worked ?? dto.worked_hours),
    observations: dto.observations ?? undefined,
  };
}

/**
 * Respuesta completa → dominio.
 *
 * Reglas:
 *  - Preferir `staff`; si viene vacío, usar `items` como fallback.
 *  - Si el backend no entrega totales, se calculan desde las filas.
 *  - `totalPending` se calcula desde las filas cuando están disponibles.
 */
export function toActivityAttendance(
  dto: ActivityAttendanceDTO,
): ActivityAttendance {
  const raw =
    dto.staff && dto.staff.length > 0 ? dto.staff : (dto.items ?? []);
  const records = raw.map(toAttendanceRecord);

  const assignedFromRows = records.length;
  const attendedFromRows = records.filter(
    (record) => record.status === "attended",
  ).length;
  const pendingFromRows = records.filter(
    (record) => record.status === "pending",
  ).length;

  const totalAssigned = dto.total_assigned ?? assignedFromRows;
  const totalAttended = dto.total_attended ?? attendedFromRows;

  return {
    activityId: dto.id_activity,
    totalAssigned,
    totalAttended,
    totalPending:
      records.length > 0
        ? pendingFromRows
        : Math.max(0, totalAssigned - totalAttended),
    durationHours: toFiniteNumber(dto.activity_duration_hours),
    records,
  };
}

/** Cambios de dominio → body del PATCH. */
export function toUpdateDto(updates: AttendanceUpdate[]): AttendanceUpdateDTO {
  return {
    items: updates.map((update) => {
      const item: AttendanceUpdateItemDTO = {
        id_staff: update.idStaff,
        attended: toAttended(update.status),
      };

      // Los campos opcionales solo se envían si el caller los define; así el
      // MVP no manda campos que el backend actual no acepta (BE-01/BE-02).
      if (typeof update.hoursWorked === "number") {
        item.hours_worked = update.hoursWorked;
      }
      if (typeof update.observations === "string") {
        item.observations = update.observations;
      }

      return item;
    }),
  };
}
