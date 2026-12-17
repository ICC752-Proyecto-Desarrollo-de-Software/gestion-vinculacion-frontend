/**
 * Helpers puros del módulo `reports`: formatos chilenos, RUT, totales y CSV.
 *
 * No importan React ni la capa `api/`, por lo que se pueden probar de forma
 * aislada. La única fuente de verdad de los montos y horas es el backend: aquí
 * solo se formatean, nunca se recalculan.
 */

import type { PaymentReport, ReportRange, StaffPaymentRow } from "../types/report";

export const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

const CSV_HEADER =
  "RUT;Nombre;Carrera;Actividades;Horas;Monto a liquidar (CLP)";

/** `9, 2026` → `"Septiembre 2026"`. */
export function formatPeriodLabel(month: number, year: number): string {
  const name = MONTH_NAMES[month - 1] ?? "Periodo";
  return `${name} ${year}`;
}

/** Horas con coma decimal y hasta dos decimales (`5,5 h`, `0 h`). */
export function formatHours(value: number): string {
  return `${formatDecimal(value)} h`;
}

/** Número decimal con coma, sin unidad (para CSV y tablas). */
export function formatDecimal(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString("es-CL", {
    maximumFractionDigits: 2,
  });
}

/** Monto en CLP sin decimales (`$55.000`). */
export function formatClp(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Normaliza una RUT chilena: quita puntos/espacios, deja solo dígitos y el
 * dígito verificador, y convierte `k` en `K`. Devuelve `null` si no hay al
 * menos un cuerpo y un DV.
 */
export function normalizeRut(rut: string | null | undefined): string | null {
  if (!rut) return null;

  const compact = rut.replace(/[^\dkK]/g, "");
  if (compact.length < 2) return null;

  const body = compact.slice(0, -1);
  const dv = compact.slice(-1).toUpperCase();
  if (!body) return null;

  return `${body}-${dv}`;
}

/** RUT con puntos y guion (`12.345.678-9`, `15.432.109-K`); `—` si falta. */
export function formatRut(rut: string | null | undefined): string {
  const normalized = normalizeRut(rut);
  if (!normalized) return "—";

  const [body, dv] = normalized.split("-");
  if (!body || !dv) return "—";

  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped}-${dv}`;
}

/** Forma legible del tipo de actividad (`"charla"` → `"Charla"`). */
export function formatActivityType(type: string): string {
  const text = type.replace(/_/g, " ").trim();
  if (!text) return "Actividad";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Estructura mínima del directorio de laborantes necesaria para el RUT. */
export interface RutSource {
  id_staff?: number | null;
  rut?: string | null;
}

/** Mapa `id_staff → RUT normalizado`, omitiendo filas sin alguno de los dos. */
export function buildRutMap(staff: readonly RutSource[]): Map<number, string> {
  const map = new Map<number, string>();

  for (const item of staff) {
    if (typeof item.id_staff !== "number") continue;
    const normalizado = normalizeRut(item.rut);
    if (normalizado) map.set(item.id_staff, normalizado);
  }

  return map;
}

/**
 * Devuelve una copia del reporte con el RUT de cada fila resuelto por
 * `id_staff`. No altera horas ni montos; si falta el RUT queda `null`.
 */
export function withRuts(
  report: PaymentReport,
  ruts: ReadonlyMap<number, string>,
): PaymentReport {
  return {
    ...report,
    items: report.items.map((item) => ({
      ...item,
      rut: ruts.get(item.idStaff) ?? null,
    })),
  };
}

function escapeCsv(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsvRow(values: readonly string[]): string {
  return values.map(escapeCsv).join(";");
}

/**
 * Genera el CSV del reporte consolidado.
 *
 * Usa `;` (Excel en español), UTF-8 con BOM y una fila por laborante. El RUT
 * debe venir ya resuelto en `rows` (ver `withRuts`).
 */
export function buildPaymentCsv(rows: readonly StaffPaymentRow[]): string {
  const lines = [CSV_HEADER];

  for (const row of rows) {
    lines.push(
      toCsvRow([
        formatRut(row.rut),
        row.name,
        row.degreeName,
        String(row.totalActivities),
        formatDecimal(row.totalHours),
        String(Math.round(row.totalPaymentClp)),
      ]),
    );
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** `liquidacion_2026_10_22_a_2026_11_20.csv`. */
export function paymentReportFileName(range: ReportRange): string {
  const start = range.startDate.replaceAll("-", "_");
  const end = range.endDate.replaceAll("-", "_");
  return `liquidacion_${start}_a_${end}.csv`;
}

/* ---------- Rango de fechas ---------- */

/** Límite de duración del rango en días; el backend valida lo mismo. */
export const MAX_RANGE_DAYS = 366;

/** Convierte `YYYY-MM-DD` a `Date` local; `undefined` si el valor es inválido. */
export function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

/** Convierte `Date` a `YYYY-MM-DD` en la zona local. */
export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Suma días a una fecha `YYYY-MM-DD` (devuelve el valor si es inválido). */
export function addDays(value: string, days: number): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  date.setDate(date.getDate() + days);
  return formatIsoDate(date);
}

/**
 * Diferencia en días entre dos fechas `YYYY-MM-DD` (`end - start`).
 * Calcula sobre componentes de fecha para no verse afectado por horarios de verano.
 */
export function diffDays(startDate: string, endDate: string): number {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (!start || !end) return Number.NaN;
  const ms =
    Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
    Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.round(ms / 86_400_000);
}

/**
 * Rango de los últimos `days` días incluyendo hoy.
 *
 * @param days - Duración del preset (`30`, `60` o `90`).
 * @param now - Fecha de referencia (hoy por defecto).
 */
export function presetRange(days: 30 | 60 | 90, now = new Date()): ReportRange {
  const endDate = formatIsoDate(now);
  return { startDate: addDays(endDate, -(days - 1)), endDate };
}

/** Meses calendario cubiertos por el rango, en orden cronológico. */
export function monthsInRange(
  range: ReportRange,
): { month: number; year: number }[] {
  const start = parseIsoDate(range.startDate);
  const end = parseIsoDate(range.endDate);
  if (!start || !end || start > end) return [];

  const months: { month: number; year: number }[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cursor <= last) {
    months.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

/** Mes y año de una fecha `YYYY-MM-DD` (etiqueta del query para el backend). */
export function monthYearOf(isoDate: string): { month: number; year: number } {
  const date = parseIsoDate(isoDate) ?? new Date();
  return { month: date.getMonth() + 1, year: date.getFullYear() };
}

const RANGE_DATE_FORMAT = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** `2026-10-22` + `2026-11-20` → `"22 oct 2026 al 20 nov 2026"`. */
export function rangeLabel(range: ReportRange): string {
  const start = parseIsoDate(range.startDate);
  const end = parseIsoDate(range.endDate);
  if (!start || !end) return "Rango inválido";
  return `${RANGE_DATE_FORMAT.format(start)} al ${RANGE_DATE_FORMAT.format(end)}`;
}

/**
 * Valida un rango antes de consultar.
 *
 * @returns Mensaje de error o `null` si el rango es válido.
 */
export function validateRange(range: ReportRange): string | null {
  const start = parseIsoDate(range.startDate);
  const end = parseIsoDate(range.endDate);
  if (!start || !end) return "Ingresa la fecha de inicio y la de término.";
  if (start > end) {
    return "La fecha inicial no puede ser posterior a la fecha final.";
  }
  if (diffDays(range.startDate, range.endDate) > MAX_RANGE_DAYS) {
    return `El rango no puede exceder ${MAX_RANGE_DAYS} días.`;
  }
  return null;
}
