/**
 * Implementación real (HTTP) de la API de reportes (pagos y KPIs).
 *
 * Cada método solo llama al cliente transversal (`request` / `requestFile`) y
 * convierte el DTO al dominio con el mapper. El token, los headers, los query
 * params y los mensajes de error viven en `@/lib/api`.
 */

import { request, requestFile } from "@/lib/api";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";

import type { PaymentReportPreviewDTO, LaboranteKpiDTO } from "./reports.dto";
import { toPaymentReport, toLaboranteKpis } from "./reports.mapper";
import type {
  ExportPaymentReportOptions,
  GetPaymentReportOptions,
  PaymentExportType,
  ReportsApi,
} from "./reports.types";

const BASE_PATH = "/reports/payments";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function exportFallbackFilename(
  exportType: PaymentExportType,
  year: number,
  month: number,
): string {
  return `planilla_${exportType}_${year}_${pad(month)}.xlsx`;
}

export const reportsHttpApi: ReportsApi = {
  async getPaymentReport(user, params, { signal }: GetPaymentReportOptions = {}) {
    const { month, year, startDate, endDate } = params;
    const dto = await request<PaymentReportPreviewDTO>(BASE_PATH, {
      user,
      query: {
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      },
      signal,
      errorMessages: {
        400: "El periodo seleccionado no es válido.",
        403: "No tienes permisos para ver este informe.",
        500: "No se pudo cargar el informe.",
      },
      fallbackMessage: "No se pudo cargar el informe",
    });

    return toPaymentReport(dto);
  },

  async exportPaymentReport(
    user,
    month,
    year,
    exportType,
    { signal }: ExportPaymentReportOptions = {},
  ) {
    return await requestFile(`${BASE_PATH}/export`, {
      user,
      query: { month, year, export_type: exportType },
      signal,
      fallbackFilename: exportFallbackFilename(exportType, year, month),
      errorMessages: {
        400: "El periodo seleccionado no es válido.",
        403: "No tienes permisos para exportar este informe.",
        500: "No se pudo generar el Excel de Finanzas.",
      },
      fallbackMessage: "No se pudo generar el Excel de Finanzas",
    });
  },

  async getMyKpis(user, month, year, signal) {
    const dto = await request<LaboranteKpiDTO>("/reports/my-kpis", {
      user,
      query: { month, year },
      signal,
      errorMessages: {
        403: "Acceso denegado: se requiere un perfil de laborante aprobado.",
        401: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudieron cargar tus KPIs",
    });

    return toLaboranteKpis(dto);
  },
};
