/**
 * Implementación real (HTTP) de la API de actividades (módulo `activities` del
 * backend FastAPI: persistencia en PostgreSQL con sincronización a Google Calendar).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con los mappers.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en `@/lib/api`.
 */

import type { User } from "firebase/auth";
import { request } from "@/lib/api/http";
import type {
  ActivityDTO,
  ActivityListDTO,
  MyActivityDTO,
} from "./activities.dto";
import { toActivity, toCreateDto } from "./activities.mapper";
import type {
  ActivitiesApi,
  ListActivitiesOptions,
} from "./activities.types";

/** La ruta de listado/creación es `/activities/` (con barra final; sin ella el backend redirige 307). */
const BASE_PATH = "/activities";
/** El endpoint de actividades asignadas vive en el módulo `application_call`. */
const MY_ACTIVITIES_PATH = "/application-call/my-activities";

/**
 * Consulta el listado de actividades del rango y lo normaliza a dominio.
 * La baja es lógica: el backend sigue devolviendo las canceladas, se descartan.
 */
async function fetchActivities(
  user: User,
  { timeMin, timeMax, signal }: ListActivitiesOptions = {},
) {
  const data = await request<ActivityListDTO>(`${BASE_PATH}/`, {
    user,
    signal,
    query: { time_min: timeMin, time_max: timeMax },
    fallbackMessage: "Error al obtener actividades",
  });

  return (data?.items ?? [])
    .filter((item) => item.activity_status !== "cancelada")
    .map(toActivity);
}

/** IDs de las actividades en las que el laborante autenticado está asignado. */
async function fetchAssignedActivityIds(
  user: User,
  signal?: AbortSignal,
): Promise<Set<string>> {
  const data = await request<MyActivityDTO[]>(MY_ACTIVITIES_PATH, {
    user,
    signal,
    fallbackMessage: "Error al obtener tus actividades asignadas",
  });

  return new Set((data ?? []).map((item) => item.activity_id));
}

export const activitiesHttpApi: ActivitiesApi = {
  list(user, options) {
    return fetchActivities(user, options);
  },

  async listMine(user, options) {
    // El endpoint de asignaciones no filtra por rango: se cruza con el listado
    // del rango pedido para evitar una petición de detalle por actividad.
    const [assignedIds, activities] = await Promise.all([
      fetchAssignedActivityIds(user, options?.signal),
      fetchActivities(user, options),
    ]);

    return activities.filter(
      (activity) => activity.id !== undefined && assignedIds.has(String(activity.id)),
    );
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
