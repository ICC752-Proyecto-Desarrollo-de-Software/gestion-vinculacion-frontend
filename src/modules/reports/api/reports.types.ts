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
 * Contrato de la API de reportes.
 *
 * Lo implementan `reports.api.ts` (backend real) y `reports.mock.ts`
 * (simulado). La UI solo conoce `PaymentReport` y `DownloadFile`.
 */
export interface ReportsApi {
  /** GET /reports/payments. */
  getPaymentReport(
    user: User,
    month: number,
    year: number,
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
}
