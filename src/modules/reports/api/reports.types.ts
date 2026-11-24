import type { User } from "firebase/auth";

import type { DownloadFile } from "@/lib/api";

import type { PaymentReport } from "../types/report";

/** Formatos que ofrece `GET /reports/payments/export`. */
export type PaymentExportType = "sbl" | "daily";

export interface GetPaymentReportOptions {
  /** Permite cancelar la petición al cambiar de periodo o desmontar la vista. */
  signal?: AbortSignal;
}

export interface ExportPaymentReportOptions {
  signal?: AbortSignal;
}

/**
 * Parámetros de `GET /reports/payments`.
 *
 * `month`/`year` son la etiqueta contable que el backend usa solo para el eco
 * de la respuesta; el contenido lo define `startDate`/`endDate` (opcional: sin
 * ellas el backend usa el mes completo).
 */
export interface PaymentReportParams {
  /** Mes etiqueta (1-12). */
  month: number;
  /** Año etiqueta (2020-2100). */
  year: number;
  /** Fecha inicial personalizada (`YYYY-MM-DD`). Requiere `endDate`. */
  startDate?: string;
  /** Fecha final personalizada (`YYYY-MM-DD`). Requiere `startDate`. */
  endDate?: string;
}

/**
 * Contrato de la API de reportes (pagos y KPIs personales).
 *
 * Lo implementan `reports.api.ts` (backend real) y `reports.mock.ts`
 * (simulado). La UI solo conoce `PaymentReport`, `DownloadFile` y `LaboranteKpis`.
 */
export interface ReportsApi {
  /** GET /reports/payments. */
  getPaymentReport(
    user: User,
    params: PaymentReportParams,
    options?: GetPaymentReportOptions,
  ): Promise<PaymentReport>;

  /** GET /reports/payments/export (descarga binaria autenticada). */
  exportPaymentReport(
    user: User,
    month: number,
    year: number,
    exportType: PaymentExportType,
    options?: ExportPaymentReportOptions,
  ): Promise<DownloadFile>;

  /**
   * GET /reports/my-kpis — KPIs personales (actividades, horas, ingresos)
   * del mes indicado + mes anterior. Solo laborante aprobado (403 si no).
   * Sin `month`/`year` el backend usa el mes actual en Santiago.
   */
  getMyKpis(
    user: User,
    month?: number,
    year?: number,
    signal?: AbortSignal,
  ): Promise<LaboranteKpis>;
}

/** Consolidado de KPIs de un mes. */
export interface KpiPeriod {
  /** Actividades con asistencia confirmada en el periodo. */
  activitiesAttended: number;
  /** Σ duración en horas (2 decimales). */
  totalHours: number;
  /** Σ devengado en pesos chilenos. */
  totalPaymentClp: number;
}

/** KPIs personales del laborante para el mes consultado y el anterior. */
export interface LaboranteKpis {
  /** Mes consultado (1-12). */
  month: number;
  /** Año consultado. */
  year: number;
  /** Mes consultado. */
  current: KpiPeriod;
  /** Mes cronológico anterior (zeros si no hubo actividad). */
  previous: KpiPeriod;
}
