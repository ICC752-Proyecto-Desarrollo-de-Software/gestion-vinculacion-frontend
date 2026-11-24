/**
 * DTOs: forma exacta de los datos que envía/recibe el backend (FastAPI).
 *
 * Son el contrato con el servidor y NO deben usarse en componentes: la UI trabaja
 * con `Activity`. La conversión entre ambos vive en `activities.mapper.ts`.
 *
 * Endpoints (módulo `activities`, respaldo en PostgreSQL + Google Calendar):
 *  - GET    /api/activities/             → lista ({ items, total_count })
 *  - POST   /api/activities/             → crea (requiere rol coordinador)
 *  - PATCH  /api/activities/{id_activity} → actualización parcial
 *  - DELETE /api/activities/{id_activity} → cancelación lógica
 *  - GET    /api/application-call/my-activities → actividades asignadas al
 *    laborante autenticado (`MyActivityResponse`; solo laborante aprobado)
 */

import type { ActivityStatus, ActivityType } from "../types/activity";

export interface ActivityDTO {
  id_activity: string;
  title: string;
  description?: string | null;
  location?: string | null;
  start_datetime: string; // ISO 8601
  end_datetime: string; // ISO 8601
  activity_type: ActivityType;
  activity_status: ActivityStatus;
  color?: string | null;
  activity_hourly_payment?: number | null;
  id_coordinator: number;
  coordinator_name?: string | null;
  coordinator_email?: string | null;
  html_link?: string | null;
  attendees?: string[];
}

export interface ActivityCreateDTO {
  title: string;
  description?: string | null;
  location?: string | null;
  start_datetime: string; // ISO 8601
  end_datetime: string; // ISO 8601
  activity_type: ActivityType;
  color?: string | null;
  attendees?: string[];
  /** Valor en CLP por hora de trabajo (`null` cuando la UI no lo envía). */
  activity_hourly_payment: number | null;
}

/**
 * `ActivityUpdate` del backend (body de `PATCH /activities/{id}`).
 * Es una actualización parcial: no incluye `color` porque el backend no lo
 * acepta, ni identificadores ni datos del coordinador.
 */
export interface ActivityUpdateDTO {
  title?: string;
  description?: string | null;
  location?: string | null;
  start_datetime?: string;
  end_datetime?: string;
  activity_type?: ActivityType;
  activity_hourly_payment?: number | null;
  attendees?: string[];
}

export interface ActivityListDTO {
  items: ActivityDTO[];
  total_count: number;
}

/**
 * Elemento de `GET /application-call/my-activities` (`MyActivityResponse`).
 * Solo trae la referencia a la actividad; el detalle se obtiene de `/activities/`.
 */
export interface MyActivityDTO {
  /** `id_activity` de Google Calendar (string). */
  activity_id: string;
  /** ISO 8601. */
  assigned_at: string;
  /** `null` = sin registrar; `true` = asistió; `false` = no asistió o se dio de baja. */
  attended: boolean | null;
  /** Estado de la convocatoria asociada; `null` si la asignación fue directa. */
  call_status: "abierta" | "cerrada" | null;
}
