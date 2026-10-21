/**
 * Mappers entre los DTOs del backend y el `CalendarEvent` que usa la UI.
 *
 * Son funciones puras (sin red ni estado), por lo que son fáciles de testear.
 *
 * NOTA: la lógica de "día completo" se conserva tal como estaba en `lib/api.ts`.
 * Tiene dos puntos frágiles que conviene resolver con el backend (ver TODO abajo).
 */


import type { CalendarEvent } from "@/modules/activities/calendar/types/types";

import type { CalendarEventCreateDTO, CalendarEventDTO } from "./calendar.dto";
import type { NewCalendarEvent } from "./calendar.types";
import { DEFAULT_TIME_ZONE } from "@/lib/api/config";

const ONE_HOUR_MS = 60 * 60 * 1000;

const pad = (n: number): string => String(n).padStart(2, "0");

/** Formatea una fecha en hora local: `YYYY-MM-DD` (día completo) o `YYYY-MM-DDTHH:mm`. */
function toLocalCalendarString(date: Date, isAllDay: boolean): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return isAllDay ? day : `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const isMidnight = (date: Date): boolean => date.getHours() === 0 && date.getMinutes() === 0;

/**
 * Backend → UI.
 *
 * TODO: detectar "todo el día" por medianoche exacta es frágil. Lo ideal es que el
 * backend exponga un campo `is_all_day`.
 */
export function toCalendarEvent(dto: CalendarEventDTO): CalendarEvent {
  const startDate = new Date(dto.start_time);
  const endDate = new Date(dto.end_time);

  const isAllDay =
    isMidnight(startDate) && isMidnight(endDate) && endDate.getTime() > startDate.getTime();

  return {
    id: dto.id,
    title: dto.summary || "(Sin título)",
    start: toLocalCalendarString(startDate, isAllDay),
    end: toLocalCalendarString(endDate, isAllDay),
    description: dto.description ?? undefined,
    location: dto.location ?? undefined,
    attendees: dto.attendees ?? [],
    htmlLink: dto.html_link ?? undefined,
  };
}

/**
 * Calcula el rango ISO (UTC) que se envía al backend.
 *
 * TODO: en Google Calendar la fecha final de un evento de día completo es
 * *exclusiva*. Hoy se envía `T23:59:59` del último día, lo que al volver a leerlo
 * no se detecta como "todo el día". Revisar con casos reales.
 */
function toIsoRange(event: NewCalendarEvent): { start: string; end: string } {
  const isAllDay = !event.start.includes("T");

  if (isAllDay) {
    const lastDay = event.end || event.start;
    return {
      start: new Date(`${event.start}T00:00:00`).toISOString(),
      end: new Date(`${lastDay}T23:59:59`).toISOString(),
    };
  }

  const start = new Date(event.start);
  const end = event.end ? new Date(event.end) : new Date(start.getTime() + ONE_HOUR_MS);
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * UI → Backend (cuerpo de `POST /calendar/events`).
 * Si se indica `currentUserEmail`, garantiza que el creador esté en `attendees`.
 */
export function toCreateDto(
  event: NewCalendarEvent,
  currentUserEmail?: string,
): CalendarEventCreateDTO {
  const { start, end } = toIsoRange(event);

  const attendees = [...(event.attendees ?? [])];
  if (currentUserEmail && !attendees.includes(currentUserEmail)) {
    attendees.push(currentUserEmail);
  }

  return {
    summary: event.title,
    description: event.description || null,
    location: event.location || null,
    start_time: start,
    end_time: end,
    attendees,
    time_zone: DEFAULT_TIME_ZONE,
  };
}
