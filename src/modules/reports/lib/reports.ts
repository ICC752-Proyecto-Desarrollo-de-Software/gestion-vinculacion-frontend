/**
 * Helpers puros del módulo `reports`: formatos chilenos, RUT, totales y CSV.
 *
 * No importan React ni la capa `api/`, por lo que se pueden probar de forma
 * aislada. La única fuente de verdad de los montos y horas es el backend: aquí
 * solo se formatean, nunca se recalculan.
 */

import type { PaymentReport, ReportPeriod, StaffPaymentRow } from "../types/report";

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

/** Periodo actual (mes 1–12) según la fecha local del navegador. */
export function currentPeriod(now = new Date()): ReportPeriod {
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

/** `9, 2026` → `"Septiembre 2026"`. */
export function formatPeriodLabel(month: number, year: number): string {
  const name = MONTH_NAMES[month - 1] ?? "Periodo";
  return `${name} ${year}`;
}

/** `9` → `"09"` (para nombres de archivo `YYYY_MM`). */
export function padMonth(month: number): string {
  return String(month).padStart(2, "0");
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

/** `liquidacion_YYYY_MM.csv`. */
export function paymentReportFileName(month: number, year: number): string {
  return `liquidacion_${year}_${padMonth(month)}.csv`;
}
