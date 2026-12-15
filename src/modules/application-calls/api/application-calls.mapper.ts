/**
 * Mappers entre los DTOs del backend y el `ApplicationCall` que usa la UI.
 *
 * Son funciones puras (sin red ni estado), por lo que son fáciles de testear.
 */

import type {
  ActivitySummary,
  ApplicationCall,
  CallApplicant,
  CallCounts,
} from "./application-calls.types";
import type {
  ActivitySummaryDTO,
  ApplicationCallDTO,
  AvailableApplicationCallDTO,
  CallApplicationDTO,
  CallCountsDTO,
} from "./application-calls.dto";

const EMPTY_COUNTS: CallCountsDTO = {
  aceptada: 0,
  rechazada: 0,
  seleccionada: 0,
  en_espera: 0,
};

/** Backend → UI. */
export function toApplicationCall(dto: ApplicationCallDTO): ApplicationCall {
  return {
    idCall: dto.id_call,
    activityId: dto.activity_id,
    callStatus: dto.call_status,
    callCreatedAt: dto.call_created_at,
    degreeIds: dto.degree_ids ?? [],
    counts: {
      aceptada: dto.counts?.aceptada ?? 0,
      rechazada: dto.counts?.rechazada ?? 0,
      seleccionada: dto.counts?.seleccionada ?? 0,
      en_espera: dto.counts?.en_espera ?? 0,
    },
  };
}

/** Resumen embebido de la actividad (vista del laborante). */
export function toActivitySummary(dto: ActivitySummaryDTO): ActivitySummary {
  return {
    id: dto.id_activity,
    title: dto.title,
    start: dto.start_datetime,
    end: dto.end_datetime,
    location: dto.location ?? null,
    activityHourlyPayment: dto.activity_hourly_payment ?? null,
    activityType: dto.activity_type ?? null,
  };
}

/**
 * Elemento de `GET /available` → UI.
 *
 * El backend entrega `my_status` (no `my_application_status`) y no incluye
 * `counts` ni el resumen de la actividad. El resumen llega como segundo
 * argumento, ya cruzado con `GET /activities/`.
 *
 * `myApplicationStatus` queda en `null` si el backend no lo trae, para que el
 * caller lo fusione con lo persistido en localStorage
 * (ver `lib/call-responses.storage.ts`).
 */
export function toAvailableApplicationCall(
  dto: AvailableApplicationCallDTO,
  activitySummary?: ActivitySummary,
): ApplicationCall {
  const base = toApplicationCall({ ...dto, counts: EMPTY_COUNTS });
  return {
    ...base,
    activitySummary,
    myApplicationStatus: dto.my_status ?? null,
  };
}

/**
 * Total de postulaciones recibidas (todos los estados).
 * Útil para el badge del coordinador.
 */
export function totalApplications(counts: ApplicationCall["counts"]): number {
  return (
    counts.aceptada + counts.rechazada + counts.seleccionada + counts.en_espera
  );
}

/**
 * Recalcula los conteos por estado desde el listado de postulaciones.
 *
 * Equivalente al `recalcCounts` del mock pero sobre el dominio: permite que
 * el panel de gestión muestre pills vivos (se actualizan tras cada mutación
 * sin esperar al refresh del listado de convocatorias del padre).
 */
export function countsFromApplicants(applicants: CallApplicant[]): CallCounts {
  return {
    aceptada: applicants.filter((a) => a.status === "aceptada").length,
    rechazada: applicants.filter((a) => a.status === "rechazada").length,
    seleccionada: applicants.filter((a) => a.status === "seleccionada").length,
    en_espera: applicants.filter((a) => a.status === "en_espera").length,
  };
}

/** Mapea un DTO de postulación al modelo de dominio CallApplicant. */
export function toCallApplicant(dto: CallApplicationDTO): CallApplicant {
  return {
    idApplication: dto.id_application,
    idCall: dto.id_call,
    staffId: dto.staff_id,
    status: dto.status,
    respondedAt: dto.responded_at,
    staffName: dto.staff_name,
    staffEmail: dto.staff_email,
    degreeName: dto.degree_name ?? null,
  };
}

