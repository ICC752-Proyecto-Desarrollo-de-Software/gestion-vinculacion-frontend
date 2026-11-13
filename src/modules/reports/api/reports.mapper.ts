/**
 * Mappers entre los DTOs de `GET /reports/my-kpis` y el dominio.
 *
 * Funciones puras (sin red ni estado), fáciles de testear. El mock también
 * las usa, así el modo simulado ejercita la misma lógica que el HTTP.
 */

import type { LaboranteKpiDTO } from "./reports.dto";
import type { KpiPeriod, LaboranteKpis } from "./reports.types";

function toPeriod(dto: LaboranteKpiDTO["current"]): KpiPeriod {
  return {
    activitiesAttended: dto.activities_attended,
    totalHours: dto.total_hours,
    totalPaymentClp: dto.total_payment_clp,
  };
}

/** Backend → UI. */
export function toLaboranteKpis(dto: LaboranteKpiDTO): LaboranteKpis {
  return {
    month: dto.month,
    year: dto.year,
    current: toPeriod(dto.current),
    previous: toPeriod(dto.previous),
  };
}
