/**
 * Implementación simulada de la API de calendario.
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
import { DEFAULT_TIME_ZONE } from "@/lib/api/config";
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

  const base = { time_zone: DEFAULT_TIME_ZONE, html_link: CALENDAR_URL, status: "confirmed" };

  return [
    {
      ...base,
      id: "mock-1",
      summary: "Reunión de Coordinación VCT",
      description: "Revisión de actividades del semestre y asignación de laborantes.",
      location: "Sala de reuniones VCT, Temuco",
      start_time: todayAt(10, 0),
      end_time: todayAt(11, 30),
      attendees: ["ana.perez@ufromail.cl", "coordinador@ufrontera.cl"],
    },
    {
      ...base,
      id: "mock-2",
      summary: "Taller Vocacional Liceo Pablo Neruda",
      description: "Taller presencial para difusión de carreras a estudiantes de 4to medio.",
      location: "Liceo Pablo Neruda, Temuco",
      start_time: fromNow(DAY_MS),
      end_time: fromNow(DAY_MS + 2 * HOUR_MS),
      attendees: ["ana.perez@ufromail.cl", "laborante1@ufromail.cl"],
    },
    {
      ...base,
      id: "mock-3",
      summary: "Inducción Nuevos Laborantes",
      description: "Capacitación en uso de plataforma y protocolos institucionales.",
      location: "Laboratorio Central 2",
      start_time: fromNow(2 * DAY_MS),
      end_time: fromNow(2 * DAY_MS + 90 * MINUTE_MS),
      attendees: ["ana.perez@ufromail.cl", "laborante2@ufromail.cl"],
    },
    {
      ...base,
      id: "mock-4",
      summary: "Jornada Puertas Abiertas UFRO",
      description: "Visita guiada de colegios por el campus universitario.",
      location: "Campus Andrés Bello, Temuco",
      start_time: fromNow(4 * DAY_MS),
      end_time: fromNow(4 * DAY_MS + 4 * HOUR_MS),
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
    async list(_user, { timeMin, timeMax, maxResults } = {}) {
      logger.debug("GET /calendar/events");
      await simulateLatency(300);

      let items = [...store];

      if (timeMin) {
        const min = toMillis(timeMin);
        items = items.filter((e) => toMillis(e.end_time) >= min);
      }
      if (timeMax) {
        const max = toMillis(timeMax);
        items = items.filter((e) => toMillis(e.start_time) <= max);
      }

      items.sort((a, b) => toMillis(a.start_time) - toMillis(b.start_time));
      if (maxResults) items = items.slice(0, maxResults);

      return items.map(toCalendarEvent);
    },

    async create(_user, event, { currentUserEmail } = {}) {
      logger.debug("POST /calendar/events");
      await simulateLatency(400);

      const payload = toCreateDto(event, currentUserEmail);
      const timestamp = new Date().toISOString();

      const created: CalendarEventDTO = {
        id: `mock-${++sequence}`,
        summary: payload.summary,
        description: payload.description,
        location: payload.location,
        start_time: payload.start_time,
        end_time: payload.end_time,
        attendees: payload.attendees ?? [],
        time_zone: payload.time_zone ?? DEFAULT_TIME_ZONE,
        html_link: CALENDAR_URL,
        status: "confirmed",
        created_at: timestamp,
        updated_at: timestamp,
      };

      store.push(created);
      return toCalendarEvent(created);
    },

    async remove(_user, eventId) {
      logger.debug("DELETE /calendar/events", eventId);
      await simulateLatency(300);

      store = store.filter((e) => e.id !== eventId);
    },
  };
}
