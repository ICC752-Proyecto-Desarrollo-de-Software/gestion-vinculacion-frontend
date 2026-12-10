import type { User } from "firebase/auth";
import type { ActivityType } from "@/modules/activities/types/activity";

/** Estado de una convocatoria. Espejo del enum `CallStatus` del backend. */
export type CallStatus = "abierta" | "cerrada";

/**
 * Estado de mi postulación en una convocatoria. Espejo del enum
 * `ApplicationStatus` del backend. `null` = aún no he respondido.
 */
export type MyApplicationStatus =
  | "aceptada"
  | "rechazada"
  | "seleccionada"
  | "en_espera"
  | null;

/** Únicas respuestas que puede enviar un laborante al postular. */
export type ApplyStatus = "aceptada" | "rechazada";

/** Conteo de postulaciones por estado dentro de una convocatoria. */
export interface CallCounts {
  aceptada: number;
  rechazada: number;
  seleccionada: number;
  en_espera: number;
}

/**
 * Resumen de la actividad convocada. `GET /application-call/available` solo
 * devuelve `activity_id`; la capa HTTP lo compone cruzando `GET /activities/`.
 */
export interface ActivitySummary {
  /** `id_activity` de Google Calendar (string). */
  id: string;
  title: string;
  /** ISO 8601. */
  start: string;
  /** ISO 8601. */
  end: string;
  location?: string | null;
  /** Valor en CLP por hora de trabajo en la actividad (si lo tiene). */
  activityHourlyPayment?: number | null;
  /** Tipo de actividad; chip en la tarjeta. `null` si el resumen es mínimo. */
  activityType?: ActivityType | null;
}

/** Convocatoria tal como la consume la UI (tras el mapper desde los DTOs). */
export interface ApplicationCall {
  idCall: number;
  /** Actividad convocada (`activities.id_activity`, string de Google Calendar). */
  activityId: string;
  callStatus: CallStatus;
  /** ISO 8601. */
  callCreatedAt: string;
  /** Carreras destinatarias; vacío = todas las carreras. */
  degreeIds: number[];
  counts: CallCounts;
  /**
   * Solo lo completa `GET /application-call/available` (cruzando
   * `GET /activities/`). En el listado del coordinador no existe.
   */
  activitySummary?: ActivitySummary;
  /** Solo lo trae `GET /application-call/available` (campo `my_status`). */
  myApplicationStatus?: MyApplicationStatus;
}

/** Intención de abrir una convocatoria junto con la actividad (Fase 1). */
export interface ApplicationCallDraft {
  /** Vacío = todas las carreras. */
  degreeIds: number[];
}

/** Body de `POST /application-call/` en términos de dominio. */
export interface CreateApplicationCallInput {
  activityId: string;
  degreeIds: number[];
}

/** Respuesta de dominio de `POST /application-call/{id}/applications`. */
export interface CallApplication {
  idApplication: number;
  idCall: number;
  status: ApplyStatus;
  /** ISO 8601; define el orden de llegada / lista de espera. */
  respondedAt: string;
}

/** Postulante a una convocatoria visto por el coordinador. */
export interface CallApplicant {
  idApplication: number;
  idCall: number;
  staffId: number;
  status: "aceptada" | "rechazada" | "seleccionada" | "en_espera";
  /** ISO 8601; define el orden de llegada / lista de espera. */
  respondedAt: string;
  staffName: string;
  staffEmail: string;
  degreeName: string | null;
}

/**
 * Contrato de la API de convocatorias.
 * Lo implementan `application-calls.api.ts` (backend real) y
 * `application-calls.mock.ts` (simulado). La UI solo conoce estos tipos;
 * los DTOs del backend quedan encapsulados en el mapper.
 */
export interface ApplicationCallsApi {
  /**
   * GET /application-call/ — listado completo con conteos. Solo coordinador.
   * `signal` cancela la petición si el consumidor se desmonta.
   */
  listAll(user: User, signal?: AbortSignal): Promise<ApplicationCall[]>;

  /** POST /application-call/ — abre la convocatoria de una actividad. Solo coordinador. */
  create(user: User, input: CreateApplicationCallInput): Promise<ApplicationCall>;

  /**
   * GET /application-call/available — convocatorias abiertas aplicables al
   * perfil del laborante. El backend entrega `my_status`; la capa HTTP compone
   * `activitySummary` cruzando `GET /activities/`. `signal` cancela la petición
   * (y el cruce) si el consumidor se desmonta.
   */
  listAvailable(user: User, signal?: AbortSignal): Promise<ApplicationCall[]>;

  /**
   * POST /application-call/{id}/applications — registra (o cambia) mi
   * respuesta. Solo laborante; la convocatoria debe estar abierta.
   */
  apply(user: User, idCall: number, status: ApplyStatus): Promise<CallApplication>;

  /** Cancela mi postulación = `apply(..., "rechazada")`. */
  cancelApply(user: User, idCall: number): Promise<CallApplication>;

  /**
   * GET /application-call/{call_id}/applications — lista postulaciones de
   * una convocatoria ordenadas cronológicamente por orden de llegada.
   * Solo coordinador.
   */
  listApplications(user: User, idCall: number): Promise<CallApplicant[]>;

  /**
   * PATCH /application-call/{call_id}/applications — confirma la selección
   * de postulantes (pasan a 'seleccionada' y entran a activity_staff; el resto
   * de las aceptadas a 'en_espera') y cierra la convocatoria. Solo coordinador.
   */
  confirmSelection(
    user: User,
    idCall: number,
    selectedApplicationIds: number[],
  ): Promise<ApplicationCall>;

  /**
   * Cierra la convocatoria sin seleccionar nuevos postulantes. Internamente
   * usa el `PATCH` masivo con `selected_ids: []`: las aceptadas no aprobadas
   * pasan a `en_espera` y las ya `seleccionada` se mantienen.
   */
  closeCall(user: User, idCall: number): Promise<ApplicationCall>;

  /**
   * PATCH /application-call/{call_id}/applications/{application_id} — cambia el
   * estado de una postulación según el diagrama de transiciones del backend
   * (aceptada ↔ rechazada solo con la convocatoria abierta; aceptada →
   * seleccionada/en_espera; en_espera → seleccionada). Solo coordinador.
   */
  updateApplicationStatus(
    user: User,
    idCall: number,
    idApplication: number,
    status: "aceptada" | "rechazada" | "seleccionada" | "en_espera",
  ): Promise<CallApplicant>;
}

