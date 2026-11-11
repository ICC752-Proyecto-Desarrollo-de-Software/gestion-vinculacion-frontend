/**
 * Implementación simulada de la API de asistencia.
 *
 * Es una fábrica: no ejecuta nada al importarse. Guarda DTOs en memoria, igual
 * que el backend, y devuelve el dominio a través de los mismos mappers que la
 * implementación real.
 *
 * Fixtures:
 *  - `mock-1` y `mock-6`: 3 laborantes con estados variados.
 *  - `mock-2`: 4 laborantes (2 asistieron, 1 ausente, 1 pendiente).
 *  - `mock-7`: sin laborantes asignados (para probar el estado vacío).
 *  - Cualquier actividad creada en la sesión: 3 laborantes por defecto.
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
import { getMockActivity } from "@/modules/activities/api/activities.mock";

import type { ActivityAttendanceDTO, AttendanceStaffDTO } from "./attendance.dto";
import { toActivityAttendance, toAttended } from "./attendance.mapper";
import type { AttendanceApi } from "./attendance.types";

const logger = createLogger("mock api");

const FORCE_403_KEY = "vct.mock.attendance.force-403";
const FORCE_404_KEY = "vct.mock.attendance.force-404";
const FORCE_500_KEY = "vct.mock.attendance.force-500";

interface SeedStaff {
  id: number;
  name: string;
  lastname: string;
  email: string;
  rut: string;
  attended: boolean | null;
}

const DEFAULT_SEEDS: SeedStaff[] = [
  {
    id: 12,
    name: "Martín",
    lastname: "Reyes",
    email: "m.reyes@ufromail.cl",
    rut: "11111111-1",
    attended: true,
  },
  {
    id: 15,
    name: "Carla",
    lastname: "Vera",
    email: "c.vera@ufromail.cl",
    rut: "22222222-2",
    attended: false,
  },
  {
    id: 18,
    name: "Esteban",
    lastname: "Díaz",
    email: "e.diaz@ufromail.cl",
    rut: "33333333-3",
    attended: null,
  },
];

const SEEDS_BY_ACTIVITY: Record<string, SeedStaff[]> = {
  "mock-1": DEFAULT_SEEDS,
  "mock-2": [
    ...DEFAULT_SEEDS,
    {
      id: 21,
      name: "Javiera",
      lastname: "Silva",
      email: "j.silva@ufromail.cl",
      rut: "44444444-4",
      attended: true,
    },
  ],
  "mock-3": [
    {
      id: 31,
      name: "Cristóbal",
      lastname: "Medina",
      email: "c.medina@ufromail.cl",
      rut: "55555555-5",
      attended: null,
    },
    {
      id: 32,
      name: "Constanza",
      lastname: "Pinto",
      email: "c.pinto@ufromail.cl",
      rut: "66666666-6",
      attended: null,
    },
  ],
  "mock-6": DEFAULT_SEEDS,
  // Actividad sin laborantes asignados: dispara el estado vacío del modal.
  "mock-7": [],
};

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
  const seeds = SEEDS_BY_ACTIVITY[activityId] ?? DEFAULT_SEEDS;

  const staff: AttendanceStaffDTO[] = seeds.map((seed) => {
    const attended = seed.attended === true;
    const hours = attended ? duration : 0;

    return {
      id_staff: seed.id,
      staff_name: seed.name,
      staff_lastname: seed.lastname,
      staff_email: seed.email,
      staff_rut: seed.rut,
      attended: seed.attended,
      attendance_at: attended ? new Date().toISOString() : null,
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
