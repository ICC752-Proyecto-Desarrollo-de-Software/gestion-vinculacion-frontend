/**
 * Helpers puros del registro de asistencia.
 *
 * No dependen de React ni de la red: sirven tanto al hook como a los
 * componentes para calcular totales, comparar cambios y fusionar respuestas.
 */

import type {
  ActivityAttendance,
  AttendanceDraftValue,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUpdate,
} from "../types/attendance";

/** Texto visible de cada estado de asistencia (compartido por toda la UI). */
export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  pending: "Pendiente",
  attended: "Asistió",
  absent: "No asistió",
};

export interface AttendanceTotals {
  totalAssigned: number;
  totalAttended: number;
  totalPending: number;
}

/** Totales de una lista de registros (sin contar ausentes como pendientes). */
export function countAttendance(
  records: AttendanceRecord[],
): AttendanceTotals {
  return {
    totalAssigned: records.length,
    totalAttended: records.filter((record) => record.status === "attended")
      .length,
    totalPending: records.filter((record) => record.status === "pending").length,
  };
}

/** Totales en vivo usando el borrador del modal (antes de guardar). */
export function countDraftAttendance(
  records: AttendanceRecord[],
  draft: Record<number, AttendanceDraftValue>,
): AttendanceTotals {
  let totalAttended = 0;
  let totalPending = 0;

  for (const record of records) {
    const status = draft[record.idStaff]?.status ?? record.status;
    if (status === "attended") totalAttended += 1;
    else if (status === "pending") totalPending += 1;
  }

  return {
    totalAssigned: records.length,
    totalAttended,
    totalPending,
  };
}

/** `3.5` → `"3,5 h"` (formato estable, sin depender del locale del servidor). */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "0 h";
  const rounded = Math.round(hours * 100) / 100;
  return `${String(rounded).replace(".", ",")} h`;
}

/** Borrador inicial del modal a partir de los registros cargados. */
export function toDraft(
  records: AttendanceRecord[],
): Record<number, AttendanceDraftValue> {
  const draft: Record<number, AttendanceDraftValue> = {};

  for (const record of records) {
    draft[record.idStaff] = {
      status: record.status,
      hoursWorked: record.hoursWorked,
      observations: record.observations ?? "",
    };
  }

  return draft;
}

export interface BuildUpdatesOptions {
  /** Solo comparar/enviar horas si BE-02 está activo. */
  editableHours?: boolean;
  /** Solo comparar/enviar observaciones si BE-01 está activo. */
  observations?: boolean;
}

/**
 * Filas modificadas respecto de los datos guardados.
 * Devuelve solo lo necesario para el PATCH (nunca una lista vacía de más).
 */
export function buildUpdates(
  attendance: ActivityAttendance,
  draft: Record<number, AttendanceDraftValue>,
  { editableHours = false, observations = false }: BuildUpdatesOptions = {},
): AttendanceUpdate[] {
  const updates: AttendanceUpdate[] = [];

  for (const record of attendance.records) {
    const value = draft[record.idStaff];
    if (!value) continue;

    const statusChanged = value.status !== record.status;
    const hoursChanged =
      editableHours &&
      Math.abs(value.hoursWorked - record.hoursWorked) > 0.001;
    const observationsChanged =
      observations &&
      (value.observations ?? "") !== (record.observations ?? "");

    if (!statusChanged && !hoursChanged && !observationsChanged) continue;

    const update: AttendanceUpdate = {
      idStaff: record.idStaff,
      status: value.status,
    };

    if (hoursChanged) update.hoursWorked = value.hoursWorked;
    if (observationsChanged) update.observations = value.observations;

    updates.push(update);
  }

  return updates;
}

/**
 * Fusiona la respuesta del PATCH con el estado actual.
 *
 * El contrato documentado puede devolver `staff: []` aunque los totales sí se
 * actualicen. En ese caso se aplican los cambios localmente para no perder las
 * filas; si la respuesta trae filas, esa respuesta manda.
 */
export function applyAttendanceUpdates(
  current: ActivityAttendance,
  response: ActivityAttendance,
  updates: AttendanceUpdate[],
): ActivityAttendance {
  if (response.records.length > 0) return response;

  const byId = new Map(updates.map((update) => [update.idStaff, update]));

  const records = current.records.map((record) => {
    const update = byId.get(record.idStaff);
    if (!update) return record;

    const attended = update.status === "attended";
    return {
      ...record,
      status: update.status,
      hoursWorked: attended
        ? (update.hoursWorked ?? current.durationHours)
        : 0,
      observations:
        typeof update.observations === "string"
          ? update.observations
          : record.observations,
      attendanceAt: attended ? new Date().toISOString() : undefined,
    };
  });

  return {
    ...current,
    ...countAttendance(records),
    durationHours: response.durationHours || current.durationHours,
    records,
  };
}
