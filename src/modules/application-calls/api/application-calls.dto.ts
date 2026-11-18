/**
 * DTOs: forma exacta de los datos que envía/recibe el backend (FastAPI,
 * módulo `application_call`).
 *
 * Son el contrato con el servidor y NO deben usarse en componentes: la UI
 * trabaja con `ApplicationCall`. La conversión vive en `application-calls.mapper.ts`.
 *
 * Endpoints reales:
 *  - POST /api/application-call/                      → crea (coordinador, 201)
 *  - GET  /api/application-call/                      → lista con counts (coordinador)
 *  - GET  /api/application-call/available             → lista del laborante
 *    (`AvailableCallResponse`: sin counts ni resumen de actividad)
 *  - POST /api/application-call/{id}/applications     → acepta/rechaza (laborante, 201)
 *  - PATCH /api/application-call/{id}/applications/{application_id}
 *    → cambia el estado de una postulación (coordinador; ver
 *      `application_call_service.update_application_status`)
 */

import type { ActivityType } from "@/modules/activities/types/activity";

/** Conteos por estado de postulación (`CallCounts` del backend). */
export interface CallCountsDTO {
  aceptada: number;
  rechazada: number;
  seleccionada: number;
  en_espera: number;
}

/** `ApplicationCallResponse` del backend. */
export interface ApplicationCallDTO {
  id_call: number;
  activity_id: string;
  call_status: "abierta" | "cerrada";
  call_created_at: string; // ISO 8601
  degree_ids: number[];
  counts: CallCountsDTO;
}

/** `ApplicationCallCreate` del backend (body de POST /application-call/). */
export interface ApplicationCallCreateDTO {
  activity_id: string;
  /** `null` o vacío = todas las carreras. */
  degree_ids?: number[] | null;
}

/** `CallApplicationCreate` del backend (body de POST /{id}/applications). */
export interface CallApplicationCreateDTO {
  status: "aceptada" | "rechazada";
}

/** `CallApplicationResponse` del backend. */
export interface CallApplicationDTO {
  id_application: number;
  id_call: number;
  staff_id: number;
  status: "aceptada" | "rechazada" | "seleccionada" | "en_espera";
  responded_at: string; // ISO 8601
  staff_name: string;
  staff_email: string;
  degree_name?: string | null;
}

/** `ConfirmSelectionRequest` del backend (body de PATCH /{id}/applications). */
export interface ConfirmSelectionDTO {
  selected_ids: number[];
}

/** `ApplicationStatusUpdate` del backend (body de PATCH /{id}/applications/{application_id}). */
export interface ApplicationStatusUpdateDTO {
  status: "aceptada" | "rechazada" | "seleccionada" | "en_espera";
}


/**
 * Resumen de la actividad que arma el frontend a partir de `GET /activities/`.
 *
 * `GET /application-call/available` solo devuelve `activity_id`; el resumen se
 * cruza por ese id para no mostrar convocatorias sin datos de la actividad.
 */
export interface ActivitySummaryDTO {
  id_activity: string;
  title: string;
  start_datetime: string; // ISO 8601
  end_datetime: string; // ISO 8601
  location?: string | null;
  activity_hourly_payment?: number | null;
  /** Tipo de actividad (enum `ActivityType`); chip en la tarjeta. */
  activity_type?: ActivityType | null;
}

/**
 * Elemento de `GET /application-call/available` (`AvailableCallResponse`):
 * convocatoria + mi respuesta inline. No incluye `counts` ni el resumen de la
 * actividad; `applicationCallsHttpApi.listAvailable` completa el resumen
 * cruzando `GET /activities/`.
 */
export interface AvailableApplicationCallDTO
  extends Omit<ApplicationCallDTO, "counts"> {
  my_status?:
    | "aceptada"
    | "rechazada"
    | "seleccionada"
    | "en_espera"
    | null;
}
