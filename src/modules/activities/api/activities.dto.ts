/**
 * DTOs: forma exacta de los datos que envía/recibe el backend (FastAPI).
 *
 * Son el contrato con el servidor y NO deben usarse en componentes: la UI trabaja
 * con `Activity`. La conversión entre ambos vive en `activities.mapper.ts`.
 *
 * Endpoints (módulo `activities`, respaldo en PostgreSQL + Google Calendar):
 *  - GET    /api/activities/             → lista ({ items, total_count })
 *  - POST   /api/activities/             → crea (requiere rol coordinador)
 *  - DELETE /api/activities/{id_activity} → cancelación lógica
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
  activity_payment?: number | null;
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
}

export interface ActivityListDTO {
  items: ActivityDTO[];
  total_count: number;
}
