import { USE_MOCK } from "@/lib/api/config";
import { reportsHttpApi } from "./reports.api";
import { createReportsMockApi } from "./reports.mock";
import type { ReportsApi } from "./reports.types";

/**
 * API de reportería (KPIs y reportes).
 * Es el único lugar donde se decide entre la implementación real y la simulada.
 */
export const reportsApi: ReportsApi = USE_MOCK ? createReportsMockApi() : reportsHttpApi;

export type { KpiPeriod, LaboranteKpis, ReportsApi } from "./reports.types";
