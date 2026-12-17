/**
 * Implementación real (HTTP) de la API de actividades (módulo `activities` del
 * backend FastAPI: persistencia en PostgreSQL con sincronización a Google Calendar).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con los mappers.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en `@/lib/api`.
 */

import type { User } from "firebase/auth";
import { dedupe, request } from "@/lib/api";
import type {
  ActivityDTO,
  ActivityListDTO,
  MyActivityDTO,
} from "./activities.dto";
import { toActivity, toCreateDto, toUpdateDto } from "./activities.mapper";
import type {
  ActivitiesApi,
  AssignedActivity,
  ListActivitiesOptions,
} from "./activities.types";

/** La ruta de listado/creación es `/activities/` (con barra final; sin ella el backend redirige 307). */
const BASE_PATH = "/activities";
/** El endpoint de actividades asignadas vive en el módulo `application_call`. */
const MY_ACTIVITIES_PATH = "/application-call/my-activities";

/** Normaliza un valor de rango a una parte de key estable (`Date` → ISO). */
function toKeyPart(value?: Date | string): string {
  if (value === undefined) return "";
  return value instanceof Date ? value.toISOString() : value;
}

/**
 * `GET /activities/` crudo (DTO de lista) con dedup de peticiones en vuelo.
 *
 * Es el único punto del frontend hacia el listado: lo usan `fetchActivities`,
 * `invitations.listActivityDetails` y `application-calls.listActivitySummaries`.
 * Si la misma consulta (uid + rango) ya está en vuelo, los consumidores se
 * unen a esa promesa en vez de disparar otra petición (ver
 * `src/lib/api/inflight.ts` y el README de `activities`).
 *
 * `options.signal` cancela la petición **solo cuando se suelta el último
 * consumidor** (refcount en `dedupe`): cancelar de forma individual no rompe
 * a los demás unidos a la misma promesa.
 */
export function requestActivityList(
  user: User,
  { timeMin, timeMax, signal }: ListActivitiesOptions = {},
): Promise<ActivityListDTO> {
  const key = `activities:list:${user.uid}:${toKeyPart(timeMin)}:${toKeyPart(timeMax)}`;
  return dedupe(
    key,
    (shared) =>
      request<ActivityListDTO>(`${BASE_PATH}/`, {
        user,
        signal: shared,
        query: { time_min: timeMin, time_max: timeMax },
        fallbackMessage: "Error al obtener actividades",
      }),
    signal,
  );
}

/**
 * Consulta el listado de actividades del rango y lo normaliza a dominio.
 * La baja es lógica: el backend sigue devolviendo las canceladas, se descartan.
 */
async function fetchActivities(
  user: User,
  options: ListActivitiesOptions = {},
) {
  const data = await requestActivityList(user, options);

  return (data?.items ?? [])
    .filter((item) => item.activity_status !== "cancelada")
    .map(toActivity);
}

/**
 * Asignaciones del laborante (`MyActivityResponse[]`), aún sin cruzar con el
 * detalle. Dedup por uid: `listMine` y `listMineDetailed` comparten la misma
 * petición cuando coinciden en el tiempo. `signal` cancela solo si es el
 * último consumidor (ver `inflight.ts`).
 */
async function fetchMyAssignments(
  user: User,
  signal?: AbortSignal,
): Promise<MyActivityDTO[]> {
  const data = await dedupe(
    `activities:mine:${user.uid}`,
    (shared) =>
      request<MyActivityDTO[]>(MY_ACTIVITIES_PATH, {
        user,
        signal: shared,
        fallbackMessage: "Error al obtener tus actividades asignadas",
      }),
    signal,
  );

  return data ?? [];
}

/**
 * Actividades asignadas al laborante con su estado de asistencia (historial).
 *
 * El endpoint de asignaciones no filtra por rango: se cruza con el listado
 * del rango pedido para evitar una petición de detalle por actividad.
 */
async function fetchAssignedActivities(
  user: User,
  options: ListActivitiesOptions = {},
): Promise<AssignedActivity[]> {
  const [assignments, activities] = await Promise.all([
    fetchMyAssignments(user, options?.signal),
    fetchActivities(user, options),
  ]);

  const byId = new Map(assignments.map((item) => [item.activity_id, item]));

  return activities
    .filter((activity) => activity.id !== undefined)
    .map((activity) => {
      const info = byId.get(String(activity.id));
      if (!info) return null;
      return {
        activity,
        attended: info.attended,
        assignedAt: info.assigned_at,
        callStatus: info.call_status,
      };
    })
    .filter((item): item is AssignedActivity => item !== null);
}

export const activitiesHttpApi: ActivitiesApi = {
  list(user, options) {
    return fetchActivities(user, options);
  },

  async listMine(user, options) {
    const assigned = await fetchAssignedActivities(user, options);
    return assigned.map((item) => item.activity);
  },

  listMineDetailed(user, options) {
    return fetchAssignedActivities(user, options);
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

  async update(user, activityId, activity) {
    const dto = await request<ActivityDTO>(
      `${BASE_PATH}/${encodeURIComponent(activityId)}`,
      {
        user,
        method: "PATCH",
        body: toUpdateDto(activity),
        errorMessages: {
          403: "Acceso denegado: solo los coordinadores pueden editar actividades.",
          404: "La actividad ya no existe.",
          422: "Datos de la actividad inválidos: revise fechas, tipo y pago.",
        },
        fallbackMessage: "No se pudo actualizar la actividad",
      },
    );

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
