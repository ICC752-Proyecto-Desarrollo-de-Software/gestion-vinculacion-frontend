/**
 * Utilidades de rango para consultar actividades.
 *
 * El backend filtra por ventana (`timeMin`/`timeMax`), así que cada vista
 * decide el rango que necesita: el calendario pide un mes con contexto de los
 * meses vecinos; historial/trazabilidad/home pedirán rangos distintos.
 */

/**
 * Ventana de un mes visible: desde el día 1 del mes anterior hasta el final
 * del mes siguiente (misma cobertura que usaba el store del calendario, para
 * que el `MiniCalendar` tenga eventos de los meses vecinos).
 *
 * @example
 * const { activities } = useActivities(monthWindow(date));
 */
export function monthWindow(date: Date): { timeMin: Date; timeMax: Date } {
  const year = date.getFullYear();
  const month = date.getMonth();
  return {
    timeMin: new Date(year, month - 1, 1),
    timeMax: new Date(year, month + 2, 0, 23, 59, 59),
  };
}

/** Meses cortos, en el mismo orden que muestra el backend. */
const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

const pad = (n: number): string => String(n).padStart(2, "0");

/**
 * Parsea un `start` de `Activity` a `Date` local, o `null` si es inválido.
 * Día completo (`YYYY-MM-DD`, sin hora): arma las partes a mano, porque un ISO
 * sin hora se interpreta en UTC y podría caer al día anterior en Chile.
 */
function parseActivityDate(start: string): Date | null {
  if (!start.includes("T")) {
    const [y, m, d] = start.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }
  const date = new Date(start);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * `"18 Jun 2026 • 10:30 hrs"` a partir de un ISO 8601 de `Activity.start`.
 * Si el valor es de día completo (`YYYY-MM-DD`, sin hora), devuelve solo la fecha.
 *
 * @example
 * formatActivityDate("2026-06-18T10:30") // "18 Jun 2026 • 10:30 hrs"
 */
export function formatActivityDate(start: string): string {
  const date = parseActivityDate(start);
  if (!date) return start;

  // Día completo (medianoche): solo fecha, sin hora.
  if (!start.includes("T")) {
    return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()}`;
  }

  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()} • ${pad(date.getHours())}:${pad(date.getMinutes())} hrs`;
}

/**
 * Día del mes de `Activity.start`, sin el resto de la fecha.
 *
 * @example
 * activityDayNumber("2026-10-31")        // "31"
 * activityDayNumber("2026-10-31T14:30")  // "31"
 */
export function activityDayNumber(start: string): string {
  const date = parseActivityDate(start);
    return date ? pad(date.getDate()) : start;
}

/** Día de la semana corto en español, con inicial mayúscula: "Lun"…"Dom". */
const WEEKDAY_SHORT = new Intl.DateTimeFormat("es-CL", { weekday: "short" });

/**
 * Día de la semana de `Activity.start`, abreviado a 3 caracteres.
 * Intl `es-CL` da "sáb." → quita el punto final y capitaliza.
 *
 * @example
 * activityWeekdayShort("2026-10-31")        // "Sáb"
 * activityWeekdayShort("2026-10-31T14:30")  // "Sáb"
 */
export function activityWeekdayShort(start: string): string {
  const date = parseActivityDate(start);
  if (!date) return start;

  const raw = WEEKDAY_SHORT.format(date).replace(".", "");
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
