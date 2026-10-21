import { USE_MOCK } from "@/lib/api/config";
import { calendarHttpApi } from "./calendar.api";
import { createCalendarMockApi } from "./calendar.mock";
import type { CalendarApi } from "./calendar.types";

/**
 * API de calendario.
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const calendarApi: CalendarApi = USE_MOCK ? createCalendarMockApi() : calendarHttpApi;

export type {
  CalendarApi,
  CreateCalendarEventOptions,
  ListCalendarEventsOptions,
  NewCalendarEvent,
} from "./calendar.types";
