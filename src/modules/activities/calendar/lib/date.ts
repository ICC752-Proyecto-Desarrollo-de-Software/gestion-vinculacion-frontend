/* Date helpers: native Date only; calendar dates are plain "YYYY-MM-DD" keys. */

export const pad = (n: number) => String(n).padStart(2, "0");

/** Local "YYYY-MM-DD" key for a date. */
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Parses "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" as local time. */
export function parseLocal(value: string): Date {
  const [datePart = "", timePart = ""] = value.split("T");
  const [y = 1970, m = 1, d = 1] = datePart.split("-").map(Number);
  const [hh = 0, mm = 0] = timePart ? timePart.split(":").map(Number) : [];
  return new Date(y, m - 1, d, hh, mm);
}

/** "YYYY-MM-DD" -> local Date at midnight. */
export const fromKey = (key: string) => parseLocal(key);

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** First day of d's week, per weekStartsOn (0 = Sunday). */
export const startOfWeek = (d: Date, weekStartsOn: number) =>
  addDays(d, -((d.getDay() - weekStartsOn + 7) % 7));

/** <input type="date"> value: "YYYY-MM-DD". */
export const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** <input type="time"> value: "HH:mm". */
export const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** A fixed-length month grid: `weeks` whole weeks covering the 1st of
 *  `month`, starting on the weekStartsOn boundary. */
export function monthGrid(
  year: number,
  month: number,
  weekStartsOn: number,
  weeks = 6
): Date[] {
  const offset = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(year, month, 1 - offset + i));
}
