/**
 * Implementación simulada de la API de actividades.
 *
 * Es una fábrica: el store y las fechas semilla se construyen al llamar a
 * `createCalendarMockApi()`, no al importar el archivo (sin efectos secundarios).
 *
 * Guarda DTOs, igual que el backend, y pasa por los mismos mappers que la
 * implementación real, así el modo mock también ejercita esa lógica.
 */


import { simulateLatency } from "@/lib/api/mock";

import type { CalendarEventDTO } from "./calendar.dto";
import { toCalendarEvent, toCreateDto } from "./calendar.mapper";
import type { CalendarApi } from "./calendar.types";
import { createLogger } from "@/lib/api/logger";

const logger = createLogger("mock api");

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const CALENDAR_URL = "https://calendar.google.com";

const toMillis = (value: Date | string): number => new Date(value).getTime();

/** Eventos de ejemplo, relativos al momento en que se crea el mock. */
function buildSeedEvents(now: Date = new Date()): CalendarEventDTO[] {
  const todayAt = (hour: number, minute = 0): string =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute).toISOString();

  const fromNow = (offsetMs: number): string => new Date(now.getTime() + offsetMs).toISOString();

  const base = {
    activity_status: "programada" as const,
    activity_payment: null,
    id_coordinator: 1,
    coordinator_name: "Coordinación VCT",
    coordinator_email: "coordinador@ufrontera.cl",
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
      attendees: ["ana.perez@ufromail.cl", "coordinador@ufrontera.cl"],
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
      attendees: ["ana.perez@ufromail.cl", "laborante1@ufromail.cl"],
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
      attendees: [
        "ana.perez@ufromail.cl",
        "laborante1@ufromail.cl",
        "laborante2@ufromail.cl",
      ],
    },
  ];
}

export function createCalendarMockApi(): CalendarApi {
  let store = buildSeedEvents();
  let sequence = store.length;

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
        .map(toCalendarEvent);
    },

    async create(_user, event, { currentUserEmail } = {}) {
      logger.debug("POST /activities/");
      await simulateLatency(400);

      const payload = toCreateDto(event, currentUserEmail);

      const created: CalendarEventDTO = {
        id_activity: `mock-${++sequence}`,
        title: payload.title,
        description: payload.description,
        location: payload.location,
        start_datetime: payload.start_datetime,
        end_datetime: payload.end_datetime,
        activity_type: payload.activity_type,
        activity_status: "programada",
        activity_payment: null,
        id_coordinator: 1,
        coordinator_name: "Coordinación VCT",
        coordinator_email: "coordinador@ufrontera.cl",
        html_link: CALENDAR_URL,
        attendees: payload.attendees ?? [],
      };

      store.push(created);
      return toCalendarEvent(created);
    },

    async remove(_user, eventId) {
      logger.debug("DELETE /activities/", eventId);
      await simulateLatency(300);

      // Como en el backend: la cancelación es lógica (el evento queda "cancelada").
      store = store.map((e) =>
        e.id_activity === eventId ? { ...e, activity_status: "cancelada" as const } : e
      );
    },
  };
}
