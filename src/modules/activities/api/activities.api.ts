/**
 * Implementación real (HTTP) de la API de actividades (módulo `activities` del
 * backend FastAPI: persistencia en PostgreSQL con sincronización a Google Calendar).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con los mappers.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en `@/lib/api`.
 */

import { request } from "@/lib/api/http";
import type { ActivityDTO, ActivityListDTO } from "./activities.dto";
import { toActivity, toCreateDto } from "./activities.mapper";
import type { ActivitiesApi } from "./activities.types";

/** La ruta de listado/creación es `/activities/` (con barra final; sin ella el backend redirige 307). */
const BASE_PATH = "/activities";

export const activitiesHttpApi: ActivitiesApi = {
  async list(user, { timeMin, timeMax, signal } = {}) {
    const data = await request<ActivityListDTO>(`${BASE_PATH}/`, {
      user,
      signal,
      query: { time_min: timeMin, time_max: timeMax },
      fallbackMessage: "Error al obtener actividades",
    });

    // La baja es lógica: el backend sigue devolviendo las canceladas.
    return (data?.items ?? [])
      .filter((item) => item.activity_status !== "cancelada")
      .map(toActivity);
  },

  async get(user, activityId) {
    const dto = await request<ActivityDTO>(`${BASE_PATH}/${encodeURIComponent(activityId)}`, {
      user,
      errorMessages: {
        404: "Actividad no encontrada.",
      },
      fallbackMessage: "Error al obtener la actividad",
    });

    return toActivity(dto);
  },

  async create(user, activity, { currentUserEmail } = {}) {
    const dto = await request<ActivityDTO>(`${BASE_PATH}/`, {
      user,
      method: "POST",
      body: toCreateDto(activity, currentUserEmail),
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden programar actividades.",
        422: "Datos de la actividad inválidos: revise fechas y campos obligatorios.",
      },
      fallbackMessage: "No se pudo crear la actividad",
    });

    return toActivity(dto);
  },

  async remove(user, activityId) {
    await request(`${BASE_PATH}/${encodeURIComponent(activityId)}`, {
      user,
      method: "DELETE",
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden cancelar actividades.",
      },
      fallbackMessage: "No se pudo cancelar la actividad",
    });
  },
};
