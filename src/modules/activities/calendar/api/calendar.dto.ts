/**
 * DTOs: forma exacta de los datos que envía/recibe el backend (FastAPI).
 *
 * Son el contrato con el servidor y NO deben usarse en componentes: la UI trabaja
 * con `CalendarEvent`. La conversión entre ambos vive en `calendar.mapper.ts`.
 */

export interface CalendarEventDTO {
  id: string;
  summary: string;
  description?: string | null;
  location?: string | null;
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  attendees?: string[];
  time_zone: string;
  html_link?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CalendarEventCreateDTO {
  summary: string;
  description?: string | null;
  location?: string | null;
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  attendees?: string[];
  time_zone?: string;
}

export interface CalendarEventListDTO {
  items: CalendarEventDTO[];
  total_count: number;
}
