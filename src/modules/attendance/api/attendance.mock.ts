/**
 * Implementación simulada de la API de asistencia.
 *
 * Es una fábrica: no ejecuta nada al importarse. Guarda DTOs en memoria, igual
 * que el backend, y devuelve el dominio a través de los mismos mappers que la
 * implementación real.
 *
 * Fixtures:
 *  - `mock-1`: 1 fila derivada de attendees.
 *  - `mock-2`: 13 filas con estados variados; conserva la paginación de 10.
 *  - `mock-6/8/9/11`: incluyen a la sesión con estados confirmada, ausente o pendiente.
 *  - `mock-7`: sin laborantes asignados (estado vacío).
 *  - Cualquier actividad creada: filas derivadas exclusivamente de sus attendees.
 *
 * Errores forzables desde la consola del navegador:
 *  - `localStorage.setItem("vct.mock.attendance.force-403", "true")`
 *  - `localStorage.setItem("vct.mock.attendance.force-404", "true")`
 *  - `localStorage.setItem("vct.mock.attendance.force-500", "true")`
 *
 * Quitar la clave (o ponerla en `"false"`) desactiva el error.
 */

import { ApiError } from "@/lib/api/errors";
import { createLogger } from "@/lib/api/logger";
import { simulateLatency } from "@/lib/api/mock";
import {
  getMockActivity,
  initialAttendanceState,
} from "@/modules/activities/api/activities.mock";
import { isActivityEnded } from "@/modules/activities/lib/date";

import type { ActivityAttendanceDTO, AttendanceStaffDTO } from "./attendance.dto";
import { toActivityAttendance, toAttended } from "./attendance.mapper";
import type { AttendanceApi } from "./attendance.types";

const logger = createLogger("mock api");

const FORCE_403_KEY = "vct.mock.attendance.force-403";
const FORCE_404_KEY = "vct.mock.attendance.force-404";
const FORCE_500_KEY = "vct.mock.attendance.force-500";

function readFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function assertNoForcedError(): void {
  if (readFlag(FORCE_403_KEY)) {
    throw new ApiError(
      403,
      "No tienes permisos para consultar la asistencia de esta actividad.",
    );
  }
  if (readFlag(FORCE_404_KEY)) {
    throw new ApiError(404, "La actividad ya no existe.");
  }
  if (readFlag(FORCE_500_KEY)) {
    throw new ApiError(500, "No se pudo cargar la asistencia.");
  }
}

function durationHoursOf(activityId: string): number {
  const activity = getMockActivity(activityId);
  if (!activity) return 0;

  const start = new Date(activity.start_datetime).getTime();
  const end = new Date(activity.end_datetime).getTime();
  const hours = (end - start) / 3_600_000;

  return Number.isFinite(hours) && hours > 0
    ? Math.round(hours * 100) / 100
    : 0;
}

function buildAttendance(activityId: string): ActivityAttendanceDTO {
  const activity = getMockActivity(activityId);
  if (!activity) {
    throw new ApiError(404, "La actividad ya no existe.");
  }

  const duration = durationHoursOf(activityId);
  const staff: AttendanceStaffDTO[] = (activity.attendees ?? []).map((email, index) => {
    const hash = fnv1a(email);
    const localPart = email.split("@")[0] ?? email;
    const nameParts = localPart.split(/[._-]+/).filter(Boolean);
    const staffName = titleCasePart(nameParts[0] ?? `laborante${index + 1}`);
    const staffLastname = titleCasePart(nameParts.slice(1).join(" "));
    const attended = initialAttendanceState(activityId, email);
    const hours = attended === true ? duration : 0;

    return {
      id_staff: hash,
      staff_name: staffName,
      staff_lastname: staffLastname,
      staff_email: email,
      staff_rut: syntheticRut(email),
      attended,
      attendance_at: attended === true ? new Date().toISOString() : null,
      hours_worked: hours,
      worked_hours: hours,
      observations: null,
    };
  });

  return {
    id_activity: activityId,
    total_assigned: staff.length,
    total_attended: staff.filter((row) => row.attended === true).length,
    activity_duration_hours: duration,
    staff,
    items: staff,
  };
}

export function createAttendanceMockApi(): AttendanceApi {
  const store = new Map<string, ActivityAttendanceDTO>();

  function getOrCreate(activityId: string): ActivityAttendanceDTO {
    const existing = store.get(activityId);
    if (existing) return existing;

    const created = buildAttendance(activityId);
    store.set(activityId, created);
    return created;
  }

  return {
    async get(_user, activityId, { signal } = {}) {
      logger.debug(`GET /activities/${activityId}/attendance`);
      await simulateLatency(350);

      if (signal?.aborted) {
        throw new DOMException("Petición cancelada", "AbortError");
      }

      assertNoForcedError();
      return toActivityAttendance(getOrCreate(activityId));
    },

    async update(_user, activityId, updates) {
      logger.debug(`PATCH /activities/${activityId}/attendance`, updates.length);
      await simulateLatency(450);

      assertNoForcedError();

      const activity = getMockActivity(activityId);
      if (!activity) {
        throw new ApiError(404, "La actividad ya no existe.");
      }
      if (activity.activity_status === "cancelada") {
        throw new ApiError(
          400,
          "No se puede registrar asistencia de una actividad cancelada.",
        );
      }
      if (updates.length === 0) {
        throw new ApiError(400, "No hay cambios para guardar.");
      }
      if (
        activity.activity_status !== "finalizada" &&
        !isActivityEnded(activity.start_datetime, activity.end_datetime)
      ) {
        throw new ApiError(
          400,
          "No se puede registrar asistencia hasta que finalice la actividad.",
        );
      }

      const dto = getOrCreate(activityId);
      const staff = dto.staff ?? [];
      const duration = dto.activity_duration_hours ?? durationHoursOf(activityId);
      const byId = new Map(staff.map((row) => [row.id_staff, row]));

      for (const update of updates) {
        const row = byId.get(update.idStaff);
        if (!row) {
          throw new ApiError(
            400,
            `El laborante ${update.idStaff} no está asignado a esta actividad.`,
          );
        }

        row.attended = toAttended(update.status);
        const hours =
          row.attended === true
            ? (update.hoursWorked ?? duration)
            : 0;

        row.hours_worked = hours;
        row.worked_hours = hours;
        row.attendance_at =
          row.attended === true ? new Date().toISOString() : null;

        if (typeof update.observations === "string") {
          row.observations = update.observations;
        }
      }

      dto.total_assigned = staff.length;
      dto.total_attended = staff.filter((row) => row.attended === true).length;
      dto.items = staff;

      return toActivityAttendance(dto);
    },
  };
}

/**
 * Funciones auxiliares para generar datos de prueba.
 *
 * Estas funciones no forman parte de la API simulada, pero se incluyen aquí
 * para facilitar la generación de datos consistentes y realistas en los mocks.
 */

function fnv1a(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function titleCasePart(value: string): string {
  return value
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function rutCheckDigit(body: number): string {
  let sum = 0;
  let multiplier = 2;
  const digits = String(body);
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    sum += Number(digits[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }
  const remainder = 11 - (sum % 11);
  if (remainder === 11) return "0";
  if (remainder === 10) return "K";
  return String(remainder);
}

function syntheticRut(email: string): string {
  const body = fnv1a(email) % 100000000;
  return `${String(body).padStart(8, "0")}-${rutCheckDigit(body)}`;
}
