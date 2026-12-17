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
  CallApplicant,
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
      activity_hourly_payment: activity.activity_hourly_payment,
      activity_type: activity.activity_type,
    } satisfies ActivitySummaryDTO);
  }

  return {
    id: activityId,
    title: "Actividad",
    start: fallbackDate,
    end: fallbackDate,
    location: null,
    activityHourlyPayment: null,
    activityType: null,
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
        // Canónico: una convocatoria abierta solo tiene aceptada/rechazada.
        // 14 postulados en total: lista larga para el modal del coordinador.
        counts: countsOf({ aceptada: 12, rechazada: 2 }),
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
        // Cerrada con en_espera (para probar la promoción desde la UI).
        counts: countsOf({ rechazada: 3, seleccionada: 2, en_espera: 2 }),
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
        counts: countsOf({ rechazada: 2, en_espera: 2 }),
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
        counts: countsOf({ rechazada: 1, seleccionada: 1, en_espera: 2 }),
      },
      myApplicationStatus: "en_espera",
    },
    // --- Semillas para la vista del laborante (convocatorias abiertas) ---
    // La UI oculta las abiertas cuya actividad ya terminó o está asignada al
    // laborante de sesión, por eso se ligan a actividades futuras y libres.
    {
      dto: {
        id_call: 6,
        activity_id: "mock-7", // mañana, no asignada → «Solicitar unirse»
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 6 * 3_600_000).toISOString(),
        degree_ids: [], // todas las carreras
        counts: countsOf({ aceptada: 2 }),
      },
      myApplicationStatus: null,
    },
    {
      dto: {
        id_call: 7,
        activity_id: "mock-13", // +3 días, no asignada → badge «Postulada»
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        degree_ids: [5, 6, 7], // FCJE: Contador, Derecho, Ing. Comercial
        counts: countsOf({ aceptada: 3, rechazada: 1 }),
      },
      myApplicationStatus: "aceptada",
    },
    {
      dto: {
        id_call: 8,
        activity_id: "mock-14", // +5 días, no asignada → reapostular
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 36 * 3_600_000).toISOString(),
        degree_ids: [], // todas las carreras
        counts: countsOf({ aceptada: 1, rechazada: 2 }),
      },
      myApplicationStatus: "rechazada",
    },
    {
      dto: {
        id_call: 9,
        activity_id: "mock-15", // +7 días, no asignada → badge «En espera»
        call_status: "abierta",
        call_created_at: new Date(Date.now() - 4 * 86_400_000).toISOString(),
        degree_ids: [], // todas las carreras
        // Canónico: los counts de una abierta solo mezclan aceptada/rechazada.
        // `en_espera` vive solo en `my_status` (no canónico a propósito: en el
        // backend real ese estado aparece recién tras el cierre, pero la semilla
        // lo usa para poder observar el badge «En espera» en la vista laborante).
        counts: countsOf({ aceptada: 2, rechazada: 1 }),
      },
      myApplicationStatus: "en_espera",
    },
  ];
  let sequence = store.length;

  /** Postulantes simulados para las convocatorias del mock. */
  const applicantsStore: CallApplicant[] = [
    // Convocatoria 1 (mock-1: FCJE)
    {
      idApplication: 101,
      idCall: 1,
      staffId: 11,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 36 * 3_600_000).toISOString(),
      staffName: "Martina Soto",
      staffEmail: "martina.soto@ufromail.cl",
      degreeName: "Ingeniería Comercial",
    },
    {
      idApplication: 102,
      idCall: 1,
      staffId: 12,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
      staffName: "Ignacio Reyes",
      staffEmail: "ignacio.reyes@ufromail.cl",
      degreeName: "Contador Público y Auditor",
    },
    {
      idApplication: 103,
      idCall: 1,
      staffId: 13,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 24 * 3_600_000).toISOString(),
      staffName: "Camila Carrasco",
      staffEmail: "camila.carrasco@ufromail.cl",
      degreeName: "Derecho",
    },
    {
      idApplication: 104,
      idCall: 1,
      staffId: 14,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 16 * 3_600_000).toISOString(),
      staffName: "Lucas Valenzuela",
      staffEmail: "lucas.valenzuela@ufromail.cl",
      degreeName: "Ingeniería Comercial",
    },
    {
      idApplication: 105,
      idCall: 1,
      staffId: 15,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 8 * 3_600_000).toISOString(),
      staffName: "Valentina Morales",
      staffEmail: "valentina.morales@ufromail.cl",
      degreeName: "Derecho",
    },
    // Convocatoria 2 (mock-2: Todas las carreras)
    {
      idApplication: 201,
      idCall: 2,
      staffId: 21,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 22 * 3_600_000).toISOString(),
      staffName: "Benjamín Araya",
      staffEmail: "benjamin.araya@ufromail.cl",
      degreeName: "Ingeniería Civil Informática",
    },
    {
      idApplication: 202,
      idCall: 2,
      staffId: 22,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 20 * 3_600_000).toISOString(),
      staffName: "Fernanda Castro",
      staffEmail: "fernanda.castro@ufromail.cl",
      degreeName: "Psicología",
    },
    {
      idApplication: 203,
      idCall: 2,
      staffId: 23,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 18 * 3_600_000).toISOString(),
      staffName: "Nicolás Fuentes",
      staffEmail: "nicolas.fuentes@ufromail.cl",
      degreeName: "Medicina",
    },
    {
      idApplication: 204,
      idCall: 2,
      staffId: 24,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 15 * 3_600_000).toISOString(),
      staffName: "Javiera Silva",
      staffEmail: "javiera.silva@ufromail.cl",
      degreeName: "Enfermería",
    },
    {
      idApplication: 205,
      idCall: 2,
      staffId: 25,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 12 * 3_600_000).toISOString(),
      staffName: "Diego Contreras",
      staffEmail: "diego.contreras@ufromail.cl",
      degreeName: "Periodismo",
    },
    {
      idApplication: 206,
      idCall: 2,
      staffId: 26,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 10 * 3_600_000).toISOString(),
      staffName: "Isidora Vega",
      staffEmail: "isidora.vega@ufromail.cl",
      degreeName: "Odontología",
    },
    {
      idApplication: 207,
      idCall: 2,
      staffId: 27,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 8 * 3_600_000).toISOString(),
      staffName: "Sebastián Rojas",
      staffEmail: "sebastian.rojas@ufromail.cl",
      degreeName: "Ingeniería Civil",
    },
    {
      idApplication: 208,
      idCall: 2,
      staffId: 28,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
      staffName: "Florencia Núñez",
      staffEmail: "florencia.nunez@ufromail.cl",
      degreeName: "Arquitectura",
    },
    {
      idApplication: 209,
      idCall: 2,
      staffId: 29,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
      staffName: "Gabriel Morales",
      staffEmail: "gabriel.morales@ufromail.cl",
      degreeName: "Derecho",
    },
    {
      idApplication: 210,
      idCall: 2,
      staffId: 30,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      staffName: "Daniela Bravo",
      staffEmail: "daniela.bravo@ufromail.cl",
      degreeName: "Ingeniería Civil Eléctrica",
    },
    // Cuatro aceptadas más (211–214): llevan la convocatoria 2 a 14
    // postulados, para probar la lista larga del modal y la paginación de
    // asistentes en `ActivityDetail` (los 14 correos calzan con el mock-2).
    {
      idApplication: 211,
      idCall: 2,
      staffId: 101,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 14 * 3_600_000).toISOString(),
      staffName: "Rafael Ortiz",
      staffEmail: "rafael.ortiz@ufromail.cl",
      degreeName: "Ingeniería Comercial",
    },
    {
      idApplication: 212,
      idCall: 2,
      staffId: 102,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
      staffName: "Trinidad Álvarez",
      staffEmail: "trinidad.alvarez@ufromail.cl",
      degreeName: "Arquitectura",
    },
    {
      idApplication: 213,
      idCall: 2,
      staffId: 103,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      staffName: "Antonio Bustos",
      staffEmail: "antonio.bustos@ufromail.cl",
      degreeName: "Ingeniería Civil",
    },
    {
      idApplication: 214,
      idCall: 2,
      staffId: 104,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 1 * 3_600_000).toISOString(),
      staffName: "Catalina Muñoz",
      staffEmail: "catalina.munoz@ufromail.cl",
      degreeName: "Odontología",
    },
    // Convocatoria 3 (mock-3: Cerrada)
    {
      idApplication: 301,
      idCall: 3,
      staffId: 31,
      status: "seleccionada",
      respondedAt: new Date(Date.now() - 120 * 3_600_000).toISOString(),
      staffName: "Cristóbal Medina",
      staffEmail: "cristobal.medina@ufromail.cl",
      degreeName: "Ingeniería Civil Informática",
    },
    {
      idApplication: 302,
      idCall: 3,
      staffId: 32,
      status: "seleccionada",
      respondedAt: new Date(Date.now() - 110 * 3_600_000).toISOString(),
      staffName: "Constanza Pinto",
      staffEmail: "constanza.pinto@ufromail.cl",
      degreeName: "Ingeniería Informática",
    },
    {
      idApplication: 303,
      idCall: 3,
      staffId: 33,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 100 * 3_600_000).toISOString(),
      staffName: "Matías Herrera",
      staffEmail: "matias.herrera@ufromail.cl",
      degreeName: "Ingeniería Civil",
    },
    {
      idApplication: 304,
      idCall: 3,
      staffId: 34,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 95 * 3_600_000).toISOString(),
      staffName: "Antonia Guzmán",
      staffEmail: "antonia.guzman@ufromail.cl",
      degreeName: "Ingeniería Civil Informática",
    },
    {
      idApplication: 305,
      idCall: 3,
      staffId: 35,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 90 * 3_600_000).toISOString(),
      staffName: "Rodrigo Flores",
      staffEmail: "rodrigo.flores@ufromail.cl",
      degreeName: "Ingeniería Civil",
    },
    {
      idApplication: 306,
      idCall: 3,
      staffId: 36,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 85 * 3_600_000).toISOString(),
      staffName: "Francisca Díaz",
      staffEmail: "francisca.diaz@ufromail.cl",
      degreeName: "Ingeniería Informática",
    },
    {
      idApplication: 307,
      idCall: 3,
      staffId: 37,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 80 * 3_600_000).toISOString(),
      staffName: "Tomás Vera",
      staffEmail: "tomas.vera@ufromail.cl",
      degreeName: "Ingeniería Civil Informática",
    },
    // Convocatoria 4 (mock-4: Cerrada, FECH)
    {
      idApplication: 401,
      idCall: 4,
      staffId: 41,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 130 * 3_600_000).toISOString(),
      staffName: "Paula Contreras",
      staffEmail: "paula.contreras@ufromail.cl",
      degreeName: "Psicología",
    },
    {
      idApplication: 402,
      idCall: 4,
      staffId: 42,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 125 * 3_600_000).toISOString(),
      staffName: "Diego Muñoz",
      staffEmail: "diego.munoz@ufromail.cl",
      degreeName: "Periodismo",
    },
    {
      idApplication: 403,
      idCall: 4,
      staffId: 43,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 118 * 3_600_000).toISOString(),
      staffName: "Camila Rojas",
      staffEmail: "camila.rojas@ufromail.cl",
      degreeName: "Pedagogía en Castellano",
    },
    {
      idApplication: 404,
      idCall: 4,
      staffId: 44,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 112 * 3_600_000).toISOString(),
      staffName: "Felipe Soto",
      staffEmail: "felipe.soto@ufromail.cl",
      degreeName: "Psicología",
    },
    // Convocatoria 5 (mock-5: Cerrada, FACMED)
    {
      idApplication: 501,
      idCall: 5,
      staffId: 51,
      status: "seleccionada",
      respondedAt: new Date(Date.now() - 200 * 3_600_000).toISOString(),
      staffName: "Laura Espinoza",
      staffEmail: "laura.espinoza@ufromail.cl",
      degreeName: "Medicina",
    },
    {
      idApplication: 502,
      idCall: 5,
      staffId: 52,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 195 * 3_600_000).toISOString(),
      staffName: "Rodrigo Alarcón",
      staffEmail: "rodrigo.alarcon@ufromail.cl",
      degreeName: "Enfermería",
    },
    {
      idApplication: 503,
      idCall: 5,
      staffId: 53,
      status: "en_espera",
      respondedAt: new Date(Date.now() - 190 * 3_600_000).toISOString(),
      staffName: "Valentina Fuenzalida",
      staffEmail: "valentina.fuenzalida@ufromail.cl",
      degreeName: "Nutrición",
    },
    {
      idApplication: 504,
      idCall: 5,
      staffId: 54,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 185 * 3_600_000).toISOString(),
      staffName: "Andrés Pino",
      staffEmail: "andres.pino@ufromail.cl",
      degreeName: "Enfermería",
    },
    // Convocatoria 6 (mock-7: abierta, sin respuesta del laborante de sesión)
    {
      idApplication: 601,
      idCall: 6,
      staffId: 61,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      staffName: "Paula Herrera",
      staffEmail: "paula.herrera@ufromail.cl",
      degreeName: "Química",
    },
    {
      idApplication: 602,
      idCall: 6,
      staffId: 62,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      staffName: "Diego Salinas",
      staffEmail: "diego.salinas@ufromail.cl",
      degreeName: "Biología",
    },
    // Convocatoria 7 (mock-13: abierta, el laborante de sesión ya postuló)
    {
      idApplication: 701,
      idCall: 7,
      staffId: 71,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 40 * 3_600_000).toISOString(),
      staffName: "Fernanda Rojas",
      staffEmail: "fernanda.rojas@ufromail.cl",
      degreeName: "Derecho",
    },
    {
      idApplication: 702,
      idCall: 7,
      staffId: 72,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 34 * 3_600_000).toISOString(),
      staffName: "Matías Contreras",
      staffEmail: "matias.contreras@ufromail.cl",
      degreeName: "Contador Público y Auditor",
    },
    {
      idApplication: 703,
      idCall: 7,
      staffId: 73,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      staffName: "Camila Soto",
      staffEmail: "camila.soto@ufromail.cl",
      degreeName: "Ingeniería Comercial",
    },
    {
      idApplication: 704,
      idCall: 7,
      staffId: 74,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 20 * 3_600_000).toISOString(),
      staffName: "Rodrigo Vera",
      staffEmail: "rodrigo.vera@ufromail.cl",
      degreeName: "Derecho",
    },
    // Convocatoria 8 (mock-14: abierta, el laborante de sesión fue rechazada)
    {
      idApplication: 801,
      idCall: 8,
      staffId: 81,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
      staffName: "Javiera Fuentes",
      staffEmail: "javiera.fuentes@ufromail.cl",
      degreeName: "Trabajo Social",
    },
    {
      idApplication: 802,
      idCall: 8,
      staffId: 82,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 24 * 3_600_000).toISOString(),
      staffName: "Sebastián Muñoz",
      staffEmail: "sebastian.munoz@ufromail.cl",
      degreeName: "Psicología",
    },
    {
      idApplication: 803,
      idCall: 8,
      staffId: 83,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 18 * 3_600_000).toISOString(),
      staffName: "Antonia Gómez",
      staffEmail: "antonia.gomez@ufromail.cl",
      degreeName: "Pedagogía en Castellano",
    },
    // Convocatoria 9 (mock-15: abierta, el laborante de sesión queda «en espera»)
    {
      idApplication: 901,
      idCall: 9,
      staffId: 91,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
      staffName: "Marcelo Díaz",
      staffEmail: "marcelo.diaz@ufromail.cl",
      degreeName: "Ingeniería Comercial",
    },
    {
      idApplication: 902,
      idCall: 9,
      staffId: 92,
      status: "aceptada",
      respondedAt: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      staffName: "Carla Fuentes",
      staffEmail: "carla.fuentes@ufromail.cl",
      degreeName: "Contador Público y Auditor",
    },
    {
      idApplication: 903,
      idCall: 9,
      staffId: 93,
      status: "rechazada",
      respondedAt: new Date(Date.now() - 20 * 3_600_000).toISOString(),
      staffName: "Esteban Ruiz",
      staffEmail: "esteban.ruiz@ufromail.cl",
      degreeName: "Derecho",
    },
  ];


  /** Recalcula los counts de una convocatoria desde `applicantsStore`. */
  function recalcCounts(idCall: number): CallCountsDTO {
    const apps = applicantsStore.filter((a) => a.idCall === idCall);
    return {
      aceptada: apps.filter((a) => a.status === "aceptada").length,
      rechazada: apps.filter((a) => a.status === "rechazada").length,
      seleccionada: apps.filter((a) => a.status === "seleccionada").length,
      en_espera: apps.filter((a) => a.status === "en_espera").length,
    };
  }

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

      // Espejo de `list_available_calls` del backend: solo convocatorias
      // abiertas cuya actividad no esté cancelada ni finalizada.
      return store
        .filter((call) => {
          if (call.dto.call_status !== "abierta") return false;
          const activity = getMockActivity(call.dto.activity_id);
          return (
            activity !== undefined &&
            activity.activity_status !== "cancelada" &&
            activity.activity_status !== "finalizada"
          );
        })
        .map((call) => toDomain(call, true));
    },

    apply(_user, idCall, status) {
      return respond(idCall, status);
    },

    cancelApply(_user, idCall) {
      return respond(idCall, "rechazada");
    },

    async listApplications(_user, idCall) {
      logger.debug(`GET /application-call/${idCall}/applications`);
      await simulateLatency(300);
      return applicantsStore
        .filter((app) => app.idCall === idCall)
        .sort(
          (a, b) =>
            new Date(a.respondedAt).getTime() -
            new Date(b.respondedAt).getTime(),
        );
    },

    async confirmSelection(_user, idCall, selectedApplicationIds) {
      logger.debug(
        `PATCH /application-call/${idCall}/applications`,
        selectedApplicationIds,
      );
      await simulateLatency(450);

      const call = store.find((c) => c.dto.id_call === idCall);
      if (!call) {
        throw new ApiError(404, "La convocatoria ya no existe.");
      }
      if (call.dto.call_status === "cerrada") {
        throw new ApiError(409, "La convocatoria ya fue cerrada previamente.");
      }

      const selectedSet = new Set(selectedApplicationIds);
      for (const app of applicantsStore) {
        if (app.idCall === idCall) {
          if (selectedSet.has(app.idApplication)) {
            app.status = "seleccionada";
          } else if (app.status === "aceptada") {
            app.status = "en_espera";
          }
        }
      }

      call.dto.call_status = "cerrada";
      call.dto.counts = recalcCounts(idCall);

      return toDomain(call, false);
    },

    closeCall(user, idCall) {
      // Mismo mecanismo que el backend: cierre = selección masiva vacía.
      return this.confirmSelection(user, idCall, []);
    },

    async updateApplicationStatus(_user, idCall, idApplication, status) {
      logger.debug(
        `PATCH /application-call/${idCall}/applications/${idApplication}`,
        status,
      );
      await simulateLatency(350);

      const call = store.find((c) => c.dto.id_call === idCall);
      if (!call) {
        throw new ApiError(404, "La convocatoria ya no existe.");
      }
      const application = applicantsStore.find(
        (a) => a.idApplication === idApplication && a.idCall === idCall,
      );
      if (!application) {
        throw new ApiError(404, "La postulación ya no existe.");
      }

      const current = application.status;
      if (current === status) {
        throw new ApiError(400, `La postulación ya está en estado '${status}'.`);
      }

      // Transiciones del coordinador (espejo de application_call_service).
      const isResponse = (s: string) => s === "aceptada" || s === "rechazada";
      const changingResponse = isResponse(current) && isResponse(status);
      if (changingResponse && call.dto.call_status !== "abierta") {
        throw new ApiError(409, "La convocatoria está cerrada; no se admiten más respuestas.");
      }

      const allowedTransitions = new Set([
        "aceptada>seleccionada",
        "aceptada>en_espera",
        "en_espera>seleccionada",
      ]);
      if (!changingResponse && !allowedTransitions.has(`${current}>${status}`)) {
        throw new ApiError(400, `Transición no permitida: de '${current}' a '${status}'.`);
      }

      application.status = status;
      call.dto.counts = recalcCounts(idCall);

      return { ...application };
    },
  };
}

