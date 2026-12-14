/**
 * Implementación simulada de la API de actividades.
 *
 * Es una fábrica: el store y las fechas semilla se construyen al llamar a
 * `createActivitiesMockApi()`, no al importar el archivo (sin efectos secundarios).
 *
 * Guarda DTOs, igual que el backend, y pasa por los mismos mappers que la
 * implementación real, así el modo mock también ejercita esa lógica.
 */


import { simulateLatency } from "@/lib/api/mock";
import { ApiError } from "@/lib/api/errors";
import { MOCK_SESSION_EMAIL, MOCK_SESSION_ROLE } from "@/lib/api/config";

import type { ActivityDTO } from "./activities.dto";
import { toActivity, toCreateDto, toUpdateDto } from "./activities.mapper";
import type { ActivitiesApi, ListActivitiesOptions } from "./activities.types";
import { createLogger } from "@/lib/api/logger";

const logger = createLogger("mock api");

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const CALENDAR_URL = "https://calendar.google.com";

/**
 * Email del coordinador en el mock. **Nunca** es asistente: la lista de
 * «Aceptados» (base `attendees` + invitaciones aceptadas) y la tabla de
 * asistencia se basan en `attendees`, así que excluirlo aquí mantiene ambas
 * vistas coherentes (ver `initialAttendanceState`).
 */
const COORDINATOR_EMAIL = "coordinador@ufrontera.cl";

const toMillis = (value: Date | string): number => new Date(value).getTime();

/** Eventos de ejemplo, relativos al momento en que se crea el mock. */
function buildSeedEvents(now: Date = new Date()): ActivityDTO[] {
  const todayAt = (hour: number, minute = 0): string =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute).toISOString();

  const fromNow = (offsetMs: number): string => new Date(now.getTime() + offsetMs).toISOString();

  const base = {
    activity_status: "programada" as const,
    id_coordinator: 1,
    coordinator_name: "Coordinación VCT",
    coordinator_email: COORDINATOR_EMAIL,
    html_link: CALENDAR_URL,
  };

  return [
    {
      ...base,
      id_activity: "mock-1",
      title: "Reunión de Coordinación VCT",
      description: "Revisión de actividades del semestre y asignación de laborantes.",
      location: "Sala de reuniones VCT, Temuco",
      start_datetime: todayAt(10, 0),
      end_datetime: todayAt(11, 30),
      activity_type: "charla",
      color: "#3b5bdb",
      // El coordinador no es asistente (invariante de `attendees`).
      attendees: ["ana.perez@ufromail.cl"],
    },
    {
      ...base,
      id_activity: "mock-2",
      title: "Taller Vocacional Liceo Pablo Neruda",
      description: "Taller presencial para difusión de carreras a estudiantes de 4to medio.",
      location: "Liceo Pablo Neruda, Temuco",
      start_datetime: fromNow(DAY_MS),
      end_datetime: fromNow(DAY_MS + 2 * HOUR_MS),
      activity_type: "taller_vocacional",
      color: "#2f9e6e",
      activity_hourly_payment: 20000,
      // 13 asistentes: los 12 aceptados de la convocatoria 2 + Ana Pérez.
      // >10 se conserva para probar la paginación (10 por página).
      attendees: [
        "benjamin.araya@ufromail.cl",
        "fernanda.castro@ufromail.cl",
        "nicolas.fuentes@ufromail.cl",
        "javiera.silva@ufromail.cl",
        "diego.contreras@ufromail.cl",
        "isidora.vega@ufromail.cl",
        "sebastian.rojas@ufromail.cl",
        "florencia.nunez@ufromail.cl",
        "rafael.ortiz@ufromail.cl",
        "trinidad.alvarez@ufromail.cl",
        "antonio.bustos@ufromail.cl",
        "catalina.munoz@ufromail.cl",
        "ana.perez@ufromail.cl",
      ],
    },
    {
      ...base,
      id_activity: "mock-3",
      title: "Inducción Nuevos Laborantes",
      description: "Capacitación en uso de plataforma y protocolos institucionales.",
      location: "Laboratorio Central 2",
      start_datetime: fromNow(2 * DAY_MS),
      end_datetime: fromNow(2 * DAY_MS + 90 * MINUTE_MS),
      activity_type: "conversatorio",
      color: "#d98a1c",
      attendees: ["ana.perez@ufromail.cl", "laborante2@ufromail.cl"],
    },
    {
      ...base,
      id_activity: "mock-4",
      title: "Jornada Puertas Abiertas UFRO",
      description: "Visita guiada de colegios por el campus universitario.",
      location: "Campus Andrés Bello, Temuco",
      start_datetime: fromNow(4 * DAY_MS),
      end_datetime: fromNow(4 * DAY_MS + 4 * HOUR_MS),
      activity_type: "feria",
      color: "#d4509a",
      activity_hourly_payment: 15000,
      // Sin Diego Muñoz (`mock-4` accepted invitation): el frontend lo suma a
      // «Aceptados» desde invitaciones para ejercitar esa fusión en modo mock.
      attendees: [
        "ana.perez@ufromail.cl",
        "laborante1@ufromail.cl",
        "laborante2@ufromail.cl",
      ],
    },
    {
      ...base,
      id_activity: "mock-5",
      title: "Jornada de Inclusión Laboral",
      description: "Encuentro con equipos de vinculación para postulantes laborantes.",
      location: "Casa Central, Temuco",
      start_datetime: fromNow(6 * DAY_MS),
      end_datetime: fromNow(6 * DAY_MS + 3 * HOUR_MS),
      activity_type: "conversatorio",
      color: "#8a5cf5",
      activity_hourly_payment: 18000,
      attendees: ["ana.perez@ufromail.cl", "laborante3@ufromail.cl"],
    },
    {
      ...base,
      id_activity: "mock-6",
      title: "Laborantía de Química y Biología Molecular (Sesión 2)",
      description: "Sesión de laborantía para estudiantes de Química y Biología Molecular.",
      location: "Laboratorio de Química, Campus Los Niches",
      start_datetime: todayAt(10, 30),
      end_datetime: todayAt(12, 30),
      activity_type: "pasantia",
      color: "#e0564a",
      attendees: ["laborante1@ufromail.cl"],
    },
    {
      ...base,
      id_activity: "mock-7",
      title: "Laborantía de Química y Biología Molecular (Sesión 2)",
      description: "Sesión de laborantía para estudiantes de Química y Biología Molecular.",
      location: "Laboratorio de Química, Campus Los Niches",
      start_datetime: fromNow(DAY_MS + 10 * HOUR_MS + 30 * MINUTE_MS),
      end_datetime: fromNow(DAY_MS + 12 * HOUR_MS + 30 * MINUTE_MS),
      activity_type: "pasantia",
      color: "#e0564a",
      attendees: [],
    },
    {
      ...base,
      id_activity: "mock-8",
      title: "Charla de Orientación Vocacional",
      description: "Charla para 3º y 4º medio sobre rutas de estudio en la UFRO.",
      location: "Liceo Carmen Lyly, Temuco",
      start_datetime: fromNow(-3 * DAY_MS),
      end_datetime: fromNow(-3 * DAY_MS + 2 * HOUR_MS),
      activity_type: "charla",
      color: "#3b5bdb",
      activity_hourly_payment: 20000,
      attendees: ["laborante1@ufromail.cl"],
    },
    {
      ...base,
      id_activity: "mock-9",
      title: "Feria de Empleabilidad UFRO",
      description: "Feria con empresas para estudiantes de todos los niveles.",
      location: "Casa Central, Temuco",
      start_datetime: fromNow(-8 * DAY_MS),
      end_datetime: fromNow(-8 * DAY_MS + 4 * HOUR_MS),
      activity_type: "feria",
      color: "#d4509a",
      activity_hourly_payment: 15000,
      // Única semilla con estado `finalizada` (la fecha pasada ya la da por
      // terminada; el estado permite observar el listado con ese valor).
      activity_status: "finalizada",
      attendees: ["laborante1@ufromail.cl"],
    },
    {
      // Siempre "en curso" respecto del reloj de la sesión (relativa a `now`,
      // no a una hora fija): cubre la lista «En curso» del dashboard en
      // cualquier horario.
      ...base,
      id_activity: "mock-10",
      title: "Pasantía en Curso (jornada de hoy)",
      description: "Jornada de pasantía en curso respecto del momento de carga.",
      location: "Dirección de Vinculación, Temuco",
      start_datetime: fromNow(-30 * MINUTE_MS),
      end_datetime: fromNow(90 * MINUTE_MS),
      activity_type: "pasantia",
      color: "#e0564a",
      activity_hourly_payment: 16000,
      attendees: ["laborante1@ufromail.cl"],
    },
    {
      // Pasada y asignada SIN asistencia registrada: estado "pendiente de
      // confirmación" en Historial (attended = null).
      ...base,
      id_activity: "mock-11",
      title: "Charla Pregrado UV (Sesión pasada)",
      description: "Sesión ya realizada, aún sin confirmación de asistencia.",
      location: "Sala de conferencias, Temuco",
      start_datetime: fromNow(-2 * DAY_MS),
      end_datetime: fromNow(-2 * DAY_MS + 2 * HOUR_MS),
      activity_type: "charla",
      color: "#3b5bdb",
      activity_hourly_payment: 20000,
      attendees: ["laborante1@ufromail.cl"],
    },
    {
      // Futura pero cancelada: no aparece en listados (baja lógica) y su
      // invitación pendiente sirve para observar el 409 al responder.
      ...base,
      id_activity: "mock-12",
      title: "Feria de Carreras Liceo (cancelada)",
      description: "Actividad cancelada por el organizador.",
      location: "Liceo Pablo Neruda, Temuco",
      start_datetime: fromNow(3 * DAY_MS),
      end_datetime: fromNow(3 * DAY_MS + 3 * HOUR_MS),
      activity_type: "feria",
      color: "#d4509a",
      activity_hourly_payment: 15000,
      activity_status: "cancelada",
      attendees: [],
    },
    {
      // Futura y NO asignada: soporte de la convocatoria abierta `mock-13`
      // (ver `application-calls.mock.ts`) para la vista del laborante.
      ...base,
      id_activity: "mock-13",
      title: "Feria de Carreras Liceo Pablo Neruda",
      description: "Feria con standes de carreras para estudiantes de 4to medio.",
      location: "Liceo Pablo Neruda, Temuco",
      start_datetime: fromNow(3 * DAY_MS),
      end_datetime: fromNow(3 * DAY_MS + 4 * HOUR_MS),
      activity_type: "feria",
      color: "#d4509a",
      activity_hourly_payment: 15000,
      attendees: ["ana.perez@ufromail.cl"],
    },
    {
      // Futura y NO asignada: soporte de la convocatoria abierta `mock-14`.
      ...base,
      id_activity: "mock-14",
      title: "Conversatorio Empleabilidad Verde",
      description: "Conversatorio sobre empleabilidad en vinculación con el entorno.",
      location: "Casa Central, Temuco",
      start_datetime: fromNow(5 * DAY_MS),
      end_datetime: fromNow(5 * DAY_MS + 2 * HOUR_MS),
      activity_type: "conversatorio",
      color: "#8a5cf5",
      activity_hourly_payment: 18000,
      attendees: ["ana.perez@ufromail.cl"],
    },
    {
      // Futura y NO asignada: soporte de la convocatoria abierta `mock-15`
      // (ver `application-calls.mock.ts`), que muestra el badge «En espera».
      ...base,
      id_activity: "mock-15",
      title: "Simulacro de Entrevistas de Práctica",
      description: "Simulacro de entrevistas con retroalimentación para postulantes.",
      location: "Sala de formación, Casa Central",
      start_datetime: fromNow(7 * DAY_MS),
      end_datetime: fromNow(7 * DAY_MS + 3 * HOUR_MS),
      activity_type: "taller_vocacional",
      color: "#2f9e6e",
      activity_hourly_payment: 16000,
      attendees: ["ana.perez@ufromail.cl"],
    },
    {
      // Futura, NO asignada y SIN convocatoria: deja libre una actividad para
      // probar el flujo «Abrir convocatoria» del coordinador (y sus 409).
      ...base,
      id_activity: "mock-16",
      title: "Charla de Hábitos de Estudio",
      description: "Charla para estudiantes sobre técnicas de estudio y organización.",
      location: "Auditorio Liceo Carmen Lyly, Temuco",
      start_datetime: fromNow(8 * DAY_MS),
      end_datetime: fromNow(8 * DAY_MS + 2 * HOUR_MS),
      activity_type: "charla",
      color: "#3b5bdb",
      attendees: ["ana.perez@ufromail.cl"],
    },
  ];
}

const SESSION_ATTENDANCE = new Map<string, boolean | null>([
  ["mock-6", true],
  ["mock-8", true],
  ["mock-9", false],
  ["mock-11", null],
]);

/** Normaliza una actividad para que el laborante asignado aparezca en attendees. */
function normalizeAssignedAttendees(dto: ActivityDTO): ActivityDTO {
  if (
    !assignedActivityIds.has(dto.id_activity) ||
    dto.attendees?.includes(MOCK_SESSION_EMAIL)
  ) {
    return dto;
  }

  return {
    ...dto,
    attendees: [...(dto.attendees ?? []), MOCK_SESSION_EMAIL],
  };
}

/**
 * Registro compartido de actividades del modo mock.
 *
 * Permite que otros mocks (p. ej. `application-calls.mock.ts`) resuelvan el
 * resumen de una actividad creada en esta misma sesión de navegador, sin que
 * los dos módulos compartieran estado de fábrica.
 */
const activitiesRegistry = new Map<string, ActivityDTO>();
let seedsRegistered = false;

/**
 * Actividades "asignadas" al laborante de la sesión mock (staff 1). En el
 * backend real lo resuelve `GET /application-call/my-activities`; aquí se usa
 * un conjunto fijo para que el filtro del dashboard/calendario sea observable
 * en desarrollo. `mock-5` está porque el laborante aceptó su invitación
 * (misma regla que `invitation_service._sync_participation_on_accept`).
 */
const assignedActivityIds = new Set<string>([
  "mock-2",
  "mock-4",
  "mock-5",
  "mock-6",
  "mock-8",
  "mock-9",
  "mock-10",
  "mock-11",
]);

/** Registra las actividades semilla una sola vez. Idempotente. */
function ensureSeedsRegistered(): void {
  if (seedsRegistered) return;
  seedsRegistered = true;
  for (const seed of buildSeedEvents()) {
    const dto = normalizeAssignedAttendees(seed);
    activitiesRegistry.set(dto.id_activity, dto);
  }
}

/**
 * Devuelve la actividad mock con ese `id_activity` (semillas + creadas en
 * esta sesión). Lo usan otros mocks para embeber un resumen de actividad.
 */
export function getMockActivity(id: string): ActivityDTO | undefined {
  ensureSeedsRegistered();
  return activitiesRegistry.get(id);
}

/**
 * `true` si la actividad está asignada al laborante de la sesión mock.
 * Solo el laborante de sesión tiene participaciones en el mock, así que el
 * llamador debe combinarlo con su propio `staff_id` (lo usa
 * `invitations.mock.ts` para replicar el `409` de "ya está asignado").
 */
export function isMockAssigned(activityId: string): boolean {
  return assignedActivityIds.has(activityId);
}

/**
 * Crea (o reactiva) la participación del laborante de la sesión mock.
 * Es el equivalente a `_sync_participation_on_accept` del backend: lo llama
 * `invitations.mock.ts` cuando el laborante acepta una invitación, para que
 * la actividad aparezca en «Mis actividades asignadas».
 */
export function assignMockActivity(activityId: string): void {
  assignedActivityIds.add(activityId);
  const activity = activitiesRegistry.get(activityId);
  if (activity) {
    activitiesRegistry.set(activityId, normalizeAssignedAttendees(activity));
  }
}

/**
 * Estado inicial compartido por Historial y la tabla de asistencia.
 * - La sesión usa los overrides de fixtures indicados; las demás asignadas quedan pendientes.
 * - Los demás asistentes usan un patrón estable por su índice en attendees.
 */
export function initialAttendanceState(
  activityId: string,
  email: string,
): boolean | null {
  if (email === MOCK_SESSION_EMAIL) {
    if (SESSION_ATTENDANCE.has(activityId)) {
      return SESSION_ATTENDANCE.get(activityId) ?? null;
    }
    return assignedActivityIds.has(activityId) ? null : null;
  }

  const activity = getMockActivity(activityId);
  const attendees = activity?.attendees ?? [];
  const index = attendees.findIndex((attendee) => attendee === email);
  if (index < 0) return null;

  return [true, false, null][index % 3] ?? null;
}

export function createActivitiesMockApi(): ActivitiesApi {
  ensureSeedsRegistered();
  let store = buildSeedEvents().map(normalizeAssignedAttendees);
  let sequence = store.length;

  /** Actividades asignadas al laborante mock, con el mismo filtro de rango que `list`. */
  async function listAssigned({ timeMin, timeMax }: ListActivitiesOptions = {}) {
    logger.debug("GET /application-call/my-activities");
    await simulateLatency(300);

    let items = store.filter((e) => assignedActivityIds.has(e.id_activity));
    items = items.map(normalizeAssignedAttendees);

    if (timeMin) {
      const min = toMillis(timeMin);
      items = items.filter((e) => toMillis(e.end_datetime) >= min);
    }
    if (timeMax) {
      const max = toMillis(timeMax);
      items = items.filter((e) => toMillis(e.start_datetime) <= max);
    }

    items.sort((a, b) => toMillis(a.start_datetime) - toMillis(b.start_datetime));

    return items
      .filter((e) => e.activity_status !== "cancelada")
      .map(toActivity);
  }

  return {
    async list(_user, { timeMin, timeMax } = {}) {
      logger.debug("GET /activities/");
      await simulateLatency(300);

      let items = [...store];

      if (timeMin) {
        const min = toMillis(timeMin);
        items = items.filter((e) => toMillis(e.end_datetime) >= min);
      }
      if (timeMax) {
        const max = toMillis(timeMax);
        items = items.filter((e) => toMillis(e.start_datetime) <= max);
      }

      items.sort((a, b) => toMillis(a.start_datetime) - toMillis(b.start_datetime));

      // La baja es lógica: el backend sigue devolviendo las canceladas.
      return items
        .filter((e) => e.activity_status !== "cancelada")
        .map(toActivity);
    },

    async listMine(_user, options) {
      return listAssigned(options);
    },

    async listMineDetailed(_user, options) {
      const activities = await listAssigned(options);

      return activities.map((activity) => ({
        activity,
        attended: activity.id !== undefined
          ? initialAttendanceState(String(activity.id), MOCK_SESSION_EMAIL)
          : null,
        // El mock no guarda cuándo se asignó: se reutiliza el inicio.
        assignedAt: activity.start,
        callStatus: null,
      }));
    },

    async get(_user, activityId) {
      logger.debug("GET /activities/", activityId);
      await simulateLatency(300);

      const dto = store.find((e) => e.id_activity === activityId);
      if (!dto) {
        throw new ApiError(404, "Actividad no encontrada.");
      }
      return toActivity(dto);
    },

    async create(_user, event, { currentUserEmail } = {}) {
      logger.debug("POST /activities/");
      await simulateLatency(400);

      const payload = toCreateDto(event, currentUserEmail);
      const creatorEmail = currentUserEmail ?? _user.email;
      const excludedEmails = new Set([COORDINATOR_EMAIL]);
      if (MOCK_SESSION_ROLE === "coordinador" && creatorEmail) {
        excludedEmails.add(creatorEmail);
      }
      const attendees = (payload.attendees ?? []).filter(
        (email) => !excludedEmails.has(email),
      );

      const created: ActivityDTO = {
        id_activity: `mock-${++sequence}`,
        title: payload.title,
        description: payload.description,
        location: payload.location,
        start_datetime: payload.start_datetime,
        end_datetime: payload.end_datetime,
        activity_type: payload.activity_type,
        activity_status: "programada",
        activity_hourly_payment: payload.activity_hourly_payment,
        id_coordinator: 1,
        coordinator_name: "Coordinación VCT",
        coordinator_email: COORDINATOR_EMAIL,
        html_link: CALENDAR_URL,
        attendees,
      };

      store.push(created);
      activitiesRegistry.set(created.id_activity, created);
      return toActivity(created);
    },

    async update(_user, activityId, event) {
      logger.debug("PATCH /activities/", activityId);
      await simulateLatency(350);

      const index = store.findIndex((e) => e.id_activity === activityId);
      const current = store[index];
      if (!current) {
        throw new ApiError(404, "Actividad no encontrada.");
      }

      const payload = toUpdateDto(event);
      const updated: ActivityDTO = {
        ...current,
        title: payload.title ?? current.title,
        description: payload.description,
        location: payload.location,
        start_datetime: payload.start_datetime ?? current.start_datetime,
        end_datetime: payload.end_datetime ?? current.end_datetime,
        activity_type: payload.activity_type ?? current.activity_type,
        activity_hourly_payment: payload.activity_hourly_payment,
        attendees: payload.attendees ?? current.attendees,
      };

      store[index] = updated;
      activitiesRegistry.set(activityId, updated);
      return toActivity(updated);
    },

    async remove(_user, eventId) {
      logger.debug("DELETE /activities/", eventId);
      await simulateLatency(300);

      // Como en el backend: la cancelación es lógica (el evento queda "cancelada").
      store = store.map((e) =>
        e.id_activity === eventId ? { ...e, activity_status: "cancelada" as const } : e
      );
      const cancelled = store.find((e) => e.id_activity === eventId);
      if (cancelled) activitiesRegistry.set(eventId, cancelled);
    },
  };
}
