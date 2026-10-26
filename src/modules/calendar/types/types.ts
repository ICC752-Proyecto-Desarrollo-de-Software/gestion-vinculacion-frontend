/* Public types shared by Calendar, MiniCalendar and the activity form. */

/**
 * Tipos de la **vista** del calendario (navegación y cuadrícula).
 *
 * El modelo de dominio (`Activity`, `ActivityType`, `ActivityStatus`,
 * `ACTIVITY_TYPES`) vive en `@/modules/activities/types/activity` y debe
 * importarse desde ahí, no desde este módulo.
 */

export type CalendarView = "day" | "week" | "month";

/** What the user clicked when they pressed an empty part of the calendar. */
export interface CalendarSlot {
  /** Local date. In Day/Week it also carries the clicked time, rounded down to 30 minutes. */
  date: Date;
  /** true for a month cell or the all-day strip, false for a time slot in Day/Week. */
  allDay: boolean;
}
