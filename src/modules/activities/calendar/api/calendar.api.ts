/**
 * Implementación real (HTTP) de la API de calendario (Google Calendar vía backend FastAPI).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con los mappers.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en `@/lib/api`.
 */



import { request } from "@/lib/api/http";
import type { CalendarEventDTO, CalendarEventListDTO } from "./calendar.dto";
import { toCalendarEvent, toCreateDto } from "./calendar.mapper";
import type { CalendarApi } from "./calendar.types";

const BASE_PATH = "/calendar/events";

export const calendarHttpApi: CalendarApi = {
  async list(user, { timeMin, timeMax, maxResults, signal } = {}) {
    const data = await request<CalendarEventListDTO>(BASE_PATH, {
      user,
      signal,
      query: { time_min: timeMin, time_max: timeMax, max_results: maxResults },
      fallbackMessage: "Error al obtener eventos",
    });

    return (data?.items ?? []).map(toCalendarEvent);
  },

  async create(user, event, { currentUserEmail } = {}) {
    const dto = await request<CalendarEventDTO>(BASE_PATH, {
      user,
      method: "POST",
      body: toCreateDto(event, currentUserEmail),
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden programar actividades.",
      },
      fallbackMessage: "No se pudo crear la actividad",
    });

    return toCalendarEvent(dto);
  },

  async remove(user, eventId) {
    await request(`${BASE_PATH}/${encodeURIComponent(eventId)}`, {
      user,
      method: "DELETE",
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden eliminar actividades.",
      },
      fallbackMessage: "No se pudo eliminar la actividad",
    });
  },
};
