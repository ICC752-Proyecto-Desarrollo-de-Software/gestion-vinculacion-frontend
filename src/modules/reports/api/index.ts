import { USE_MOCK } from "@/lib/api/config";

import { createReportsMockApi } from "./reports.mock";
import { reportsHttpApi } from "./reports.api";
import type { ReportsApi } from "./reports.types";

/**
 * API de reportería (pagos y KPIs del laborante).
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const reportsApi: ReportsApi = USE_MOCK
  ? createReportsMockApi()
  : reportsHttpApi;

export type {
  ExportPaymentReportOptions,
  GetPaymentReportOptions,
  KpiPeriod,
  LaboranteKpis,
  PaymentExportType,
  ReportsApi,
} from "./reports.types";
