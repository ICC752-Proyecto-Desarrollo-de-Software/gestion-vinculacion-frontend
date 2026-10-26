import type { User } from "firebase/auth";

import type { CalendarEvent } from "@/modules/activities/calendar/types/types";

/** Evento que aún no existe en el backend (no tiene `id`). */
export type NewCalendarEvent = Omit<CalendarEvent, "id">;

export interface ListCalendarEventsOptions {
  timeMin?: Date | string;
  timeMax?: Date | string;
  /** Permite cancelar la petición (p. ej. el `signal` que entrega TanStack Query). */
  signal?: AbortSignal;
}

export interface CreateCalendarEventOptions {
  /** Si se indica, se garantiza que este email esté en la lista de asistentes. */
  currentUserEmail?: string;
}

/**
 * Contrato de la API de actividades.
 * Lo implementan `calendar.api.ts` (backend real) y `calendar.mock.ts` (simulado).
 * La UI solo conoce `CalendarEvent`; los DTOs del backend quedan encapsulados.
 */
export interface CalendarApi {
  /** GET /activities/ */
  list(user: User, options?: ListCalendarEventsOptions): Promise<CalendarEvent[]>;

  /** POST /activities/. Requiere rol de Coordinador. */
  create(
    user: User,
    event: NewCalendarEvent,
    options?: CreateCalendarEventOptions,
  ): Promise<CalendarEvent>;

  /** DELETE /activities/{id_activity}. Requiere rol de Coordinador (cancelación lógica). */
  remove(user: User, eventId: string): Promise<void>;
}
