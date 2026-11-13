/**
 * Implementación simulada de la API de reportería.
 *
 * Es una fábrica: nada se ejecuta al importar. Devuelve fixtures deterministas
 * por mes para que la navegación del calendario se pueda observar en
 * desarrollo (mes con actividad, crecimiento/decrecimiento y previous en zeros
 * cuando el mes anterior no tiene datos).
 */

import { simulateLatency } from "@/lib/api/mock";
import { createLogger } from "@/lib/api/logger";
import type { LaboranteKpiDTO } from "./reports.dto";
import { toLaboranteKpis } from "./reports.mapper";
import type { ReportsApi } from "./reports.types";

const logger = createLogger("mock api");

/**
 * Consolidado determinista por (mes, año): la paridad del mes decide si hubo
 * actividad, así se cubren los 3 estados del delta sin aleatoriedad.
 */
function buildPeriod(month: number, year: number): LaboranteKpiDTO["current"] {
  // Enero y julio sin datos → previous en zeros (delta absoluto en la UI).
  const hasActivity = month !== 1 && month !== 7;
  if (!hasActivity) {
    return { activities_attended: 0, total_hours: 0, total_payment_clp: 0 };
  }

  const base = month + (year % 10);
  const attended = (base % 7) + 2; // 2..8 actividades
  const totalHours = Math.round(attended * 4.5 * 100) / 100; // ~4,5 h c/u
  const totalPayment = attended * 18000; // $18.000 por actividad
  return {
    activities_attended: attended,
    total_hours: totalHours,
    total_payment_clp: totalPayment,
  };
}

/** Mes/año cronológicos anteriores (enero → diciembre del año previo). */
function previousMonth(month: number, year: number): { month: number; year: number } {
  return month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year };
}

export function createReportsMockApi(): ReportsApi {
  return {
    async getMyKpis(_user, month?, year?, signal?: AbortSignal) {
      logger.debug("GET /reports/my-kpis", month, year);
      await simulateLatency(300);
      if (signal?.aborted) throw new DOMException("Abortado", "AbortError");

      const now = new Date();
      const resolvedMonth = month ?? now.getMonth() + 1;
      const resolvedYear = year ?? now.getFullYear();
      const prev = previousMonth(resolvedMonth, resolvedYear);

      const dto: LaboranteKpiDTO = {
        month: resolvedMonth,
        year: resolvedYear,
        current: buildPeriod(resolvedMonth, resolvedYear),
        previous: buildPeriod(prev.month, prev.year),
      };
      return toLaboranteKpis(dto);
    },
  };
}
