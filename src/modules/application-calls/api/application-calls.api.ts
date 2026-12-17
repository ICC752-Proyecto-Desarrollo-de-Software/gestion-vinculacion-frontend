/**
 * Implementación real (HTTP) de la API de convocatorias (módulo
 * `application_call` del backend FastAPI: persistencia en PostgreSQL).
 *
 * Cada método llama a `request` y convierte DTO ↔ dominio con los mappers.
 * `listAvailable` además cruza `GET /activities/` para completar el resumen de
 * la actividad. El manejo de token, headers, errores y `detail` de FastAPI vive
 * en `@/lib/api`.
 */

import { createLogger, isAbortError, request } from "@/lib/api";
import { requestActivityList } from "@/modules/activities/api";
import type { User } from "firebase/auth";
import type {
  ApplicationCallCreateDTO,
  ApplicationCallDTO,
  ApplicationStatusUpdateDTO,
  AvailableApplicationCallDTO,
  CallApplicationCreateDTO,
  CallApplicationDTO,
  ConfirmSelectionDTO,
} from "./application-calls.dto";
import {
  toActivitySummary,
  toApplicationCall,
  toAvailableApplicationCall,
  toCallApplicant,
} from "./application-calls.mapper";

import type {
  ActivitySummary,
  ApplicationCallsApi,
  ApplyStatus,
  CallApplication,
} from "./application-calls.types";

/**
 * La ruta base es `/application-call` (la lista/creación usa barra final;
 * sin ella el backend redirige 307, igual que en `activities`).
 */
const BASE_PATH = "/application-call";

const logger = createLogger("application-calls");

/**
 * `GET /available` no incluye el resumen de la actividad: solo `activity_id`.
 * Se cruza con `GET /activities/` vía `requestActivityList` (dedup compartido
 * con los demás consumidores del listado) para que la vista del laborante
 * tenga título, fecha y ubicación sin una petición por convocatoria. Una
 * cancelación (`AbortError`) sí se propaga: no es un fallo del cruce.
 */
async function listActivitySummaries(
  user: User,
  signal?: AbortSignal,
): Promise<Map<string, ActivitySummary>> {
  try {
    const data = await requestActivityList(user, { signal });

    return new Map(
      (data?.items ?? []).map((item) => [
        item.id_activity,
        toActivitySummary(item),
      ]),
    );
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    // El listado de convocatorias sigue siendo útil aunque falle el cruce.
    logger.warn(
      "No se pudo cruzar /available con /activities/",
      err instanceof Error ? err.message : "error desconocido",
    );
    return new Map();
  }
}

/** Resumen mínimo para que una convocatoria no desaparezca si falta su actividad. */
function fallbackActivitySummary(
  dto: AvailableApplicationCallDTO,
): ActivitySummary {
  return {
    id: dto.activity_id,
    title: "Actividad",
    start: dto.call_created_at,
    end: dto.call_created_at,
    location: null,
    activityHourlyPayment: null,
    activityType: null,
  };
}

async function applyHttp(
  user: User,
  idCall: number,
  status: ApplyStatus,
): Promise<CallApplication> {
  const body: CallApplicationCreateDTO = { status };

  const dto = await request<CallApplicationDTO>(
    `${BASE_PATH}/${idCall}/applications`,
    {
      user,
      method: "POST",
      body,
      errorMessages: {
        404: "La convocatoria ya no está disponible.",
      },
      fallbackMessage: "No se pudo registrar tu respuesta",
    },
  );

  return {
    idApplication: dto.id_application,
    idCall: dto.id_call,
    status: dto.status === "rechazada" ? "rechazada" : "aceptada",
    respondedAt: dto.responded_at,
  };
}

export const applicationCallsHttpApi: ApplicationCallsApi = {
  async listAll(user, signal) {
    const data = await request<ApplicationCallDTO[]>(`${BASE_PATH}/`, {
      user,
      signal,
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden listar convocatorias.",
      },
      fallbackMessage: "No se pudieron cargar las convocatorias",
    });

    return (data ?? []).map(toApplicationCall);
  },

  async create(user, { activityId, degreeIds }) {
    const body: ApplicationCallCreateDTO = {
      activity_id: activityId,
      degree_ids: degreeIds,
    };

    const dto = await request<ApplicationCallDTO>(`${BASE_PATH}/`, {
      user,
      method: "POST",
      body,
      errorMessages: {
        403: "Acceso denegado: solo los coordinadores pueden abrir convocatorias.",
        404: "La actividad ya no existe en el sistema.",
        409: "La actividad ya tiene una convocatoria registrada.",
      },
      fallbackMessage: "No se pudo abrir la convocatoria",
    });

    return toApplicationCall(dto);
  },

  async listAvailable(user, signal) {
    const [data, summaries] = await Promise.all([
      request<AvailableApplicationCallDTO[]>(`${BASE_PATH}/available`, {
        user,
        signal,
        fallbackMessage: "No se pudieron cargar las convocatorias disponibles",
      }),
      listActivitySummaries(user, signal),
    ]);

    return (data ?? []).map((dto) =>
      toAvailableApplicationCall(
        dto,
        summaries.get(dto.activity_id) ?? fallbackActivitySummary(dto),
      ),
    );
  },

  apply: applyHttp,

  cancelApply(user, idCall) {
    return applyHttp(user, idCall, "rechazada");
  },

  async listApplications(user, idCall) {
    const data = await request<CallApplicationDTO[]>(
      `${BASE_PATH}/${idCall}/applications`,
      {
        user,
        errorMessages: {
          403: "Acceso denegado: solo los coordinadores pueden revisar postulaciones.",
          404: "La convocatoria ya no existe.",
        },
        fallbackMessage: "No se pudieron cargar las postulaciones",
      },
    );

    return (data ?? []).map(toCallApplicant);
  },

  async confirmSelection(user, idCall, selectedApplicationIds) {
    const body: ConfirmSelectionDTO = {
      selected_ids: selectedApplicationIds,
    };

    const dto = await request<ApplicationCallDTO>(
      `${BASE_PATH}/${idCall}/applications`,
      {
        user,
        method: "PATCH",
        body,
        errorMessages: {
          400: "Una o más postulaciones seleccionadas no son válidas.",
          403: "Acceso denegado: solo los coordinadores pueden confirmar la selección.",
          404: "La convocatoria ya no existe.",
          409: "La convocatoria ya fue cerrada previamente.",
        },
        fallbackMessage: "No se pudo confirmar la selección",
      },
    );

    return toApplicationCall(dto);
  },

  closeCall(user, idCall) {
    // El backend no tiene un endpoint dedicado: el cierre es la selección
    // masiva vacía. Se encapsula aquí para que la UI no dependa del detalle.
    return applicationCallsHttpApi.confirmSelection(user, idCall, []);
  },

  async updateApplicationStatus(user, idCall, idApplication, status) {
    const body: ApplicationStatusUpdateDTO = { status };

    const dto = await request<CallApplicationDTO>(
      `${BASE_PATH}/${idCall}/applications/${idApplication}`,
      {
        user,
        method: "PATCH",
        body,
        errorMessages: {
          400: "La transición de estado no está permitida.",
          403: "Acceso denegado: solo los coordinadores pueden gestionar postulaciones.",
          404: "La postulación o la convocatoria ya no existe.",
          409: "El laborante ya estaba asignado a esta actividad.",
        },
        fallbackMessage: "No se pudo actualizar la postulación",
      },
    );

    return toCallApplicant(dto);
  },
};

