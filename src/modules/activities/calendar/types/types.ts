/* Public types shared by Calendar, MiniCalendar and the activity form. */

export type CalendarView = "day" | "week" | "month";

export interface CalendarEvent {
  id?: string | number;
  title: string;
  /** "YYYY-MM-DD" for an all-day event, "YYYY-MM-DDTHH:mm" for a timed one. */
  start: string;
  /** Same format as `start`. For all-day events the end date is inclusive. */
  end?: string;
  description?: string;
  /** Any CSS color. Defaults to a rotating palette. */
  color?: string;
  location?: string;
  attendees?: string[];
  htmlLink?: string;
}

/** What the user clicked when they pressed an empty part of the calendar. */
export interface CalendarSlot {
  /** Local date. In Day/Week it also carries the clicked time, rounded down to 30 minutes. */
  date: Date;
  /** true for a month cell or the all-day strip, false for a time slot in Day/Week. */
  allDay: boolean;
}
