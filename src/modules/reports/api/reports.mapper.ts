/**
 * Conversión pura entre los DTOs del backend y el dominio de reportes.
 *
 * No hace red ni conoce React: solo transforma datos.
 */

import type {
  PaymentReportActivityDTO,
  PaymentReportItemDTO,
  PaymentReportPreviewDTO,
  KpiPeriodDTO,
  LaboranteKpiDTO,
} from "./reports.dto";
import type { KpiPeriod, LaboranteKpis } from "./reports.types";
import type {
  PaymentReport,
  StaffActivityReport,
  StaffPaymentRow,
} from "../types/report";

function toFiniteNumber(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toText(value: string | null | undefined, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

/** Actividad del backend → actividad de dominio. */
export function toStaffActivityReport(
  dto: PaymentReportActivityDTO,
): StaffActivityReport {
  return {
    activityId: dto.activity_id,
    activityDateLabel: toText(dto.activity_date, "—"),
    activityDateRaw: toText(dto.activity_date_raw, dto.activity_date ?? ""),
    activityType: toText(dto.activity_type, "Actividad"),
    durationHours: toFiniteNumber(dto.duration_hours),
    paymentClp: toFiniteNumber(dto.payment_clp),
  };
}

/** Fila del backend → fila de dominio (sin RUT, que se cruza en la vista). */
export function toStaffPaymentRow(dto: PaymentReportItemDTO): StaffPaymentRow {
  const activities = Array.isArray(dto.activities)
    ? dto.activities.map(toStaffActivityReport)
    : [];

  return {
    idStaff: dto.id_staff,
    rut: null,
    name: toText(dto.staff_name, "Laborante"),
    degreeName: toText(dto.degree_name, "—"),
    totalActivities:
      typeof dto.total_activities === "number"
        ? dto.total_activities
        : activities.length,
    totalHours: toFiniteNumber(dto.total_hours),
    totalPaymentClp: toFiniteNumber(dto.total_payment_clp),
    activities,
  };
}

/** Primer y último día de un mes (`YYYY-MM-DD`), como respaldo si el backend no envía el corte. */
function monthBoundsFallback(
  month: number,
  year: number,
): { start: string; end: string } {
  const pad = (value: number) => String(value).padStart(2, "0");
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
}

/** Respuesta completa del backend → reporte de dominio. */
export function toPaymentReport(dto: PaymentReportPreviewDTO): PaymentReport {
  const items = Array.isArray(dto.items) ? dto.items.map(toStaffPaymentRow) : [];
  const fallback = monthBoundsFallback(dto.month, dto.year);

  return {
    startDate: toText(dto.start_date, fallback.start),
    endDate: toText(dto.end_date, fallback.end),
    totalStaff:
      typeof dto.total_staff === "number" ? dto.total_staff : items.length,
    totalHours: toFiniteNumber(dto.total_hours),
    totalPaymentClp: toFiniteNumber(dto.total_payment_clp),
    items,
  };
}

/** Periodo de KPIs del backend → periodo de dominio. */
function toKpiPeriod(dto: KpiPeriodDTO): KpiPeriod {
  return {
    activitiesAttended: dto.activities_attended,
    totalHours: dto.total_hours,
    totalPaymentClp: dto.total_payment_clp,
  };
}

/** Backend → UI (`GET /reports/my-kpis`). */
export function toLaboranteKpis(dto: LaboranteKpiDTO): LaboranteKpis {
  return {
    month: dto.month,
    year: dto.year,
    current: toKpiPeriod(dto.current),
    previous: toKpiPeriod(dto.previous),
  };
}
