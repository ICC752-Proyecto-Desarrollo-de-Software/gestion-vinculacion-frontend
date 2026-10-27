/**
 * Implementación simulada de la API de convocatorias.
 *
 * Es una fábrica: no ejecuta nada al importarse. El estado (convocatorias +
 * mis respuestas) vive en el closure, como el resto de los mocks.
 *
 * Qué cubre:
 *  - Convocatorias abiertas y cerradas ligadas a las actividades semilla de
 *    `activities.mock.ts` (se resuelven vía `getMockActivity`).
 *  - `degreeIds` que calzan con `MOCK_DEGREES` (academics) y listas vacías
 *    (= todas las carreras).
 *  - `myApplicationStatus` variado para recorrer todos los estados de la UI.
 *  - `create` con 409 si la actividad ya tiene convocatoria (igual que backend).
 *  - `apply`/`cancel` que actualizan el estado y los conteos al vuelo.
 *  - Simulación de 403 con la flag `localStorage` `vct.mock.calls.force-403`
 *    (ver README.md del módulo).
 */

import { ApiError } from "@/lib/api/errors";
import { createLogger } from "@/lib/api/logger";
import { simulateLatency } from "@/lib/api/mock";
import { getMockActivity } from "@/modules/activities/api/activities.mock";
import { toActivitySummary } from "./application-calls.mapper";
import type {
  ActivitySummaryDTO,
  ApplicationCallDTO,
  CallCountsDTO,
} from "./application-calls.dto";
import type {
  ApplicationCall,
  ApplicationCallsApi,
  CallApplication,
  MyApplicationStatus,
} from "./application-calls.types";

const logger = createLogger("mock api");

/** Clave para simular el 403 de "perfil no aprobado" (ver README.md). */
const FORCE_403_KEY = "vct.mock.calls.force-403";

interface MockCall {
  dto: ApplicationCallDTO;
  /** Respuesta del laborante en modo mock (`null` = sin responder). */
  myApplicationStatus: MyApplicationStatus;
}

const ZERO_COUNTS: CallCountsDTO = {
  aceptada: 0,
  rechazada: 0,
  seleccionada: 0,
  en_espera: 0,
};

function countsOf(overrides: Partial<CallCountsDTO>): CallCountsDTO {
  return { ...ZERO_COUNTS, ...overrides };
}

function toDomain(call: MockCall, withSummary: boolean): ApplicationCall {
  const base: ApplicationCall = {
    idCall: call.dto.id_call,
    activityId: call.dto.activity_id,
    callStatus: call.dto.call_status,
    callCreatedAt: call.dto.call_created_at,
    degreeIds: call.dto.degree_ids ?? [],
    counts: { ...call.dto.counts },
  };

  if (!withSummary) return base;

  return {
    ...base,
    activitySummary: summaryFor(call.dto.activity_id, call.dto.call_created_at),
    myApplicationStatus: call.myApplicationStatus,
  };
}

/**
 * Resumen de la actividad para la vista del laborante. Si la actividad no
 * está en el registro mock (p. ej. se creó en otra pestaña) se usa un
 * placeholder para no romper la carta.
 */
function summaryFor(activityId: string, fallbackDate: string): NonNullable<
  ApplicationCall["activitySummary"]
> {
  const activity = getMockActivity(activityId);
  if (activity) {
    return toActivitySummary({
      id_activity: activity.id_activity,
      title: activity.title,
      start_datetime: activity.start_datetime,
      end_datetime: activity.end_datetime,
      location: activity.location,
      activity_payment: activity.activity_payment,
    } satisfies ActivitySummaryDTO);
  }

  return {
    id: activityId,
    title: "Actividad",
    start: fallbackDate,
    end: fallbackDate,
    location: null,
    activityPayment: null,
  };
}

function isForce403(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(FORCE_403_KEY) === "true";
  } catch {
    return false;
  }
}

function assertNotForced403(): void {
  if (isForce403()) {
    throw new ApiError(403, "Tu perfil de laborante debe estar aprobado.");
  }
}

/** Ajusta los conteos al cambiar la respuesta de un laborante. */
function recount(
  counts: CallCountsDTO,
  from: MyApplicationStatus,
  to: MyApplicationStatus,
): CallCountsDTO {
  const next = { ...counts };
  if (from === "aceptada" || from === "rechazada") next[from] = Math.max(0, next[from] - 1);
  if (to === "aceptada" || to === "rechazada") next[to] += 1;
  return next;
}

export function createApplicationCallsMockApi(): ApplicationCallsApi {
  /** Semillas: abiertas y cerradas, con estados de respuesta variados. */
  const store: MockCall[] = [
    {
      dto: {
        id_call: 1,
        activity_id: "mock-1",
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        degree_ids: [5, 6, 7], // FCJE: Contador, Derecho, Ing. Comercial
        counts: countsOf({ aceptada: 4, rechazada: 1 }),
      },
      myApplicationStatus: null,
    },
    {
      dto: {
        id_call: 2,
        activity_id: "mock-2",
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 86_400_000).toISOString(),
        degree_ids: [], // todas las carreras
        counts: countsOf({ aceptada: 7, rechazada: 2, seleccionada: 1 }),
      },
      myApplicationStatus: "aceptada",
    },
    {
      dto: {
        id_call: 3,
        activity_id: "mock-3",
        call_status: "cerrada",
        call_created_at: new Date(Date.now() - 7 * 86_400_000).toISOString(),
        degree_ids: [21, 28, 34], // FICA: Ing. Civil, Ing. Civil Informática, Ing. Informática
        counts: countsOf({ aceptada: 2, rechazada: 3, seleccionada: 2 }),
      },
      myApplicationStatus: "seleccionada",
    },
    {
      dto: {
        id_call: 4,
        activity_id: "mock-4",
        call_status: "cerrada",
        call_created_at: new Date(Date.now() - 5 * 86_400_000).toISOString(),
        degree_ids: [9, 16, 17], // FECH: Ped. Castellano, Periodismo, Psicología
        counts: countsOf({ aceptada: 1, rechazada: 5, en_espera: 3 }),
      },
      myApplicationStatus: "rechazada",
    },
    {
      dto: {
        id_call: 5,
        activity_id: "mock-5",
        call_status: "cerrada",
        call_created_at: new Date(Date.now() - 10 * 86_400_000).toISOString(),
        degree_ids: [36, 39, 40], // FACMED: Enfermería, Medicina, Nutrición
        counts: countsOf({ aceptada: 0, rechazada: 1, seleccionada: 1, en_espera: 4 }),
      },
      myApplicationStatus: "en_espera",
    },
  ];
  let sequence = store.length;

  async function respond(
    idCall: number,
    status: "aceptada" | "rechazada",
  ): Promise<CallApplication> {
    logger.debug(`POST /application-call/${idCall}/applications`, status);
    await simulateLatency(350);
    assertNotForced403();

    const call = store.find((c) => c.dto.id_call === idCall);
    if (!call) {
      throw new ApiError(404, "La convocatoria ya no está disponible.");
    }
    if (call.dto.call_status === "cerrada") {
      throw new ApiError(409, "La convocatoria está cerrada; no se admiten más respuestas.");
    }
    const previous = call.myApplicationStatus;
    if (previous === "seleccionada" || previous === "en_espera") {
      throw new ApiError(
        409,
        "La postulación ya fue gestionada por el coordinador; no se puede cambiar la respuesta.",
      );
    }

    call.dto.counts = recount(call.dto.counts, previous, status);
    call.myApplicationStatus = status;

    return {
      idApplication: idCall * 10,
      idCall,
      status,
      respondedAt: new Date().toISOString(),
    };
  }

  return {
    async listAll() {
      logger.debug("GET /application-call/");
      await simulateLatency(300);
      return store.map((call) => toDomain(call, false));
    },

    async create(_user, { activityId, degreeIds }) {
      logger.debug("POST /application-call/", activityId);
      await simulateLatency(400);

      if (store.some((c) => c.dto.activity_id === activityId)) {
        throw new ApiError(409, "La actividad ya tiene una convocatoria registrada.");
      }
      if (!getMockActivity(activityId)) {
        throw new ApiError(404, `La actividad con id ${activityId} no existe en el sistema.`);
      }

      const created: MockCall = {
        dto: {
          id_call: ++sequence,
          activity_id: activityId,
          call_status: "abierta",
          call_created_at: new Date().toISOString(),
          degree_ids: [...degreeIds],
          counts: { ...ZERO_COUNTS },
        },
        myApplicationStatus: null,
      };
      store.push(created);
      return toDomain(created, false);
    },

    async listAvailable() {
      logger.debug("GET /application-call/available");
      await simulateLatency(350);
      assertNotForced403();
      return store.map((call) => toDomain(call, true));
    },

    apply(_user, idCall, status) {
      return respond(idCall, status);
    },

    cancelApply(_user, idCall) {
      return respond(idCall, "rechazada");
    },
  };
}
