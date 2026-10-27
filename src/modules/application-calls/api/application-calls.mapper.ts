/**
 * Mappers entre los DTOs del backend y el `ApplicationCall` que usa la UI.
 *
 * Son funciones puras (sin red ni estado), por lo que son fáciles de testear.
 */

import type {
  ActivitySummary,
  ApplicationCall,
  CallApplicant,
  MyApplicationStatus,
} from "./application-calls.types";
import type {
  ActivitySummaryDTO,
  ApplicationCallDTO,
  AvailableApplicationCallDTO,
  CallApplicationDTO,
} from "./application-calls.dto";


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
    activityPayment: dto.activity_payment ?? null,
  };
}

/**
 * Elemento de `GET /available` → UI.
 * `myApplicationStatus` queda en `undefined` si el backend no lo trae, para que
 * el caller pueda fusionarlo con lo persistido en localStorage
 * (ver `lib/call-responses.storage.ts`).
 */
export function toAvailableApplicationCall(
  dto: AvailableApplicationCallDTO,
): ApplicationCall {
  const base = toApplicationCall(dto);
  return {
    ...base,
    activitySummary: toActivitySummary(dto.activity_summary),
    myApplicationStatus: (dto.my_application_status ?? null) as MyApplicationStatus,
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

