/**
 * Implementación real (HTTP) de la API de invitaciones directas (módulo
 * `application_call` del backend FastAPI: persistencia en PostgreSQL).
 *
 * Cada método llama a `request` y convierte DTO ↔ dominio con los mappers.
 * `listMine` además cruza `GET /activities/` para completar título y
 * ubicación de la actividad: `InvitationActivityResponse` no los incluye.
 * El manejo de token, headers, errores y `detail` de FastAPI vive en
 * `@/lib/api`.
 */

import { createLogger, isAbortError, request } from "@/lib/api";
import { requestActivityList } from "@/modules/activities/api";
import type { User } from "firebase/auth";
import type {
  InvitationCreateDTO,
  InvitationDTO,
  InvitationRespondDTO,
} from "./invitations.dto";
import { toInvitation } from "./invitations.mapper";
import type { InvitationsApi } from "./invitations.types";

/**
 * Barra final solo en el POST (la ruta raíz sin ella redirige 307, igual que
 * en `application-call` y `activities`).
 */
const BASE_PATH = "/application-call/invitations";

const logger = createLogger("invitations");

/**
 * Detalles de actividad (`title`/`location`) para enriquecer las invitaciones.
 *
 * El listado de invitaciones no trae esos campos, así que se cruzan con
 * `GET /activities/` vía `requestActivityList` (dedup compartido con los demás
 * consumidores del listado). Si el cruce falla, la vista sigue siendo útil con
 * el fallback ("Actividad"), por eso el error solo se registra. Una
 * cancelación (`AbortError`) sí se propaga: no es un fallo del cruce.
 */
async function listActivityDetails(
  user: User,
  signal?: AbortSignal,
): Promise<Map<string, { title: string; location: string | null }>> {
  try {
    const data = await requestActivityList(user, { signal });

    return new Map(
      (data?.items ?? []).map((item) => [
        item.id_activity,
        { title: item.title, location: item.location ?? null },
      ]),
    );
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    logger.warn(
      "No se pudo cruzar invitaciones con /activities/",
      err instanceof Error ? err.message : "error desconocido",
    );
    return new Map();
  }
}

export const invitationsHttpApi: InvitationsApi = {
  async create(user, { activityId, staffIds }) {
    const body: InvitationCreateDTO = {
      activity_id: activityId,
      staff_ids: staffIds,
    };

    const data = await request<InvitationDTO[]>(`${BASE_PATH}/`, {
      user,
      method: "POST",
      body,
      errorMessages: {
        400: "Debes invitar al menos a un laborante.",
        403: "Acceso denegado: solo los coordinadores pueden invitar laborantes.",
        404: "La actividad ya no existe en el sistema.",
        409: "La actividad no está disponible para invitaciones: debe estar programada y no haber terminado.",
      },
      fallbackMessage: "No se pudieron crear las invitaciones",
    });

    return (data ?? []).map(toInvitation);
  },

  async listMine(user, signal) {
    const [data, details] = await Promise.all([
      request<InvitationDTO[]>(`${BASE_PATH}/me`, {
        user,
        signal,
        errorMessages: {
          403: "Tu perfil de laborante debe estar aprobado para ver invitaciones.",
        },
        fallbackMessage: "No se pudieron cargar tus invitaciones",
      }),
      listActivityDetails(user, signal),
    ]);

    return (data ?? []).map((dto) => {
      const invitation = toInvitation(dto);
      const detail = details.get(dto.activity_id);
      return detail
        ? { ...invitation, activityTitle: detail.title, activityLocation: detail.location }
        : invitation;
    });
  },

  async listByActivity(user, activityId) {
    const data = await request<InvitationDTO[]>(
      `${BASE_PATH}/activity/${encodeURIComponent(activityId)}`,
      {
        user,
        errorMessages: {
          403: "Acceso denegado: solo los coordinadores pueden revisar invitaciones.",
          404: "La actividad ya no existe en el sistema.",
        },
        fallbackMessage: "No se pudieron cargar las invitaciones de la actividad",
      },
    );

    // La vista coordinador ya cruza con su propio listado de actividades,
    // así que aquí no se hace el GET extra a /activities/.
    return (data ?? []).map(toInvitation);
  },

  async respond(user, invitationId, status) {
    const body: InvitationRespondDTO = { status };

    const dto = await request<InvitationDTO>(
      `${BASE_PATH}/${invitationId}`,
      {
        user,
        method: "PATCH",
        body,
        errorMessages: {
          403: "La invitación no pertenece a tu perfil de laborante.",
          404: "La invitación ya no existe.",
          409: "La invitación ya fue respondida o la actividad ya no está disponible.",
        },
        fallbackMessage: "No se pudo registrar tu respuesta",
      },
    );

    return toInvitation(dto);
  },
};
