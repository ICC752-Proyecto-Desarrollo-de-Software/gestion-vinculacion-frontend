/**
 * Implementación real (HTTP) de la API de convocatorias (módulo
 * `application_call` del backend FastAPI: persistencia en PostgreSQL).
 *
 * Cada método se limita a: llamar a `request`, y convertir DTO ↔ dominio con
 * los mappers. El manejo de token, headers, errores y `detail` de FastAPI
 * vive en `@/lib/api`.
 */

import { ApiError, extractDetail, request } from "@/lib/api";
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
  toApplicationCall,
  toAvailableApplicationCall,
  toCallApplicant,
} from "./application-calls.mapper";

import type {
  ApplicationCallsApi,
  ApplyStatus,
  CallApplication,
} from "./application-calls.types";

/**
 * La ruta base es `/application-call` (la lista/creación usa barra final;
 * sin ella el backend redirige 307, igual que en `activities`).
 */
const BASE_PATH = "/application-call";

/** Sin `detail` utilizable, estos códigos dejan un mensaje claro en la UI. */
const LIST_AVAILABLE_ERRORS = {
  // El endpoint todavía no existe: `GET /available` cae en la ruta dinámica
  // `GET /{call_id}`; para un laborante el `coordinator_guard` de esa ruta
  // corre antes de validar el id y responde 403 (ver `remapAvailable403`).
  404: "Endpoint de convocatorias no disponible.",
  422: "Endpoint de convocatorias no disponible.",
} as const;

/** Mensaje cuando el 403 viene del guard de coordinador (endpoint ausente). */
const ENDPOINT_NOT_AVAILABLE_MESSAGE =
  "Endpoint de convocatorias no disponible.";

/** Mensaje cuando el 403 es realmente del perfil del laborante. */
const STAFF_NOT_APPROVED_MESSAGE =
  "Tu perfil de laborante debe estar aprobado.";

/**
 * Distingue los dos orígenes posibles de un 403 en `GET /available`:
 *
 *  - Endpoint ya implementado: `_resolve_staff_or_403` del backend responde
 *    con `detail` de perfil ("El perfil del laborante no está aprobado.").
 *  - Endpoint aún ausente: la ruta cae en `GET /{call_id}` y el
 *    `coordinator_guard` responde "Acceso denegado: requiere rol de
 *    coordinador." — nada que ver con el perfil.
 *
 * El discriminador es la palabra "perfil" en el `detail` del backend.
 */
function remapAvailable403(error: ApiError): ApiError {
  const detail = extractDetail(error.body) ?? "";
  const message = detail.includes("perfil")
    ? STAFF_NOT_APPROVED_MESSAGE
    : ENDPOINT_NOT_AVAILABLE_MESSAGE;
  return new ApiError(error.status, message, error.body, { cause: error });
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
  async listAll(user) {
    const data = await request<ApplicationCallDTO[]>(`${BASE_PATH}/`, {
      user,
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

  async listAvailable(user) {
    try {
      const data = await request<AvailableApplicationCallDTO[]>(
        `${BASE_PATH}/available`,
        {
          user,
          errorMessages: LIST_AVAILABLE_ERRORS,
          fallbackMessage: "No se pudieron cargar las convocatorias disponibles",
        },
      );

      return (data ?? []).map(toAvailableApplicationCall);
    } catch (err) {
      // El 403 puede venir del guard de coordinador (endpoint ausente) o de
      // una validación real de perfil; se traduce según el `detail`.
      if (err instanceof ApiError && err.status === 403) {
        throw remapAvailable403(err);
      }
      throw err;
    }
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

