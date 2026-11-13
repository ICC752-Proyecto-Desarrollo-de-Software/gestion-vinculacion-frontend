/**
 * DTOs: forma exacta de la respuesta que envía el backend (FastAPI).
 *
 * `GET /api/reports/my-kpis?month&year` (router `report_router`, guard
 * `student_staff_guard`: solo laborante aprobado). Son el contrato con el
 * servidor y NO deben usarse en componentes: la UI trabaja con
 * `LaboranteKpis` (dominio). La conversión vive en `reports.mapper.ts`.
 *
 * Semántica (igual que el reporte RF-19, server-side):
 *  - solo `attended = true` (los `null` no cuentan);
 *  - mes en zona `America/Santiago` sobre `activity_start_datetime`;
 *  - actividades canceladas excluidas;
 *  - `previous` = mes cronológico anterior (enero → diciembre del año previo).
 */

export interface KpiPeriodDTO {
  /** Actividades con asistencia confirmada en el periodo. */
  activities_attended: number;
  /** Σ duración en horas, redondeada a 2 decimales. */
  total_hours: number;
  /** Σ `activity_payment` en pesos chilenos. */
  total_payment_clp: number;
}

export interface LaboranteKpiDTO {
  /** Mes consultado (1-12). */
  month: number;
  /** Año consultado. */
  year: number;
  /** KPIs del periodo pedido. */
  current: KpiPeriodDTO;
  /** KPIs del mes anterior (zeros si no hay datos). */
  previous: KpiPeriodDTO;
}
