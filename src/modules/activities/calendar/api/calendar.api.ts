/**
 * Implementación real (HTTP) de la API de actividades (módulo `activities` del
 * backend FastAPI: persistencia en PostgreSQL con sincronización a Google Calendar).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con los mappers.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en `@/lib/api`.
 */



import { request } from "@/lib/api/http";
import type { CalendarEventDTO, CalendarEventListDTO } from "./calendar.dto";
import { toCalendarEvent, toCreateDto } from "./calendar.mapper";
import type { CalendarApi } from "./calendar.types";

/** La ruta de listado/creación es `/activities/` (con barra final; sin ella el backend redirige 307). */
const BASE_PATH = "/activities";

export const calendarHttpApi: CalendarApi = {
  async list(user, { timeMin, timeMax, signal } = {}) {
    const data = await request<CalendarEventListDTO>(`${BASE_PATH}/`, {
      user,
      signal,
      query: { time_min: timeMin, time_max: timeMax },
      fallbackMessage: "Error al obtener actividades",
    });

    // La baja es lógica: el backend sigue devolviendo las canceladas.
    return (data?.items ?? [])
      .filter((item) => item.activity_status !== "cancelada")
      .map(toCalendarEvent);
  },

  async create(user, event, { currentUserEmail } = {}) {
    const dto = await request<CalendarEventDTO>(`${BASE_PATH}/`, {
      user,
      method: "POST",
      body: toCreateDto(event, currentUserEmail),
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden programar actividades.",
        422: "Datos de la actividad inválidos: revise fechas y campos obligatorios.",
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
        403: "Acceso denegado: solo los coordinadores pueden cancelar actividades.",
      },
      fallbackMessage: "No se pudo cancelar la actividad",
    });
  },
};
