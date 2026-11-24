/**
 * DTOs del reporte de pagos: espejo exacto del JSON del backend (`snake_case`).
 *
 * Endpoints reales:
 *  - GET /api/reports/payments?month=&year=&start_date=&end_date=
 *  - GET /api/reports/payments/export?month=&year=&export_type=
 *
 * No deben importarse desde componentes; la UI trabaja con el dominio de
 * `types/report.ts` y la conversión vive en `reports.mapper.ts`.
 */

/** Actividad de una fila del reporte (`PaymentReportActivityResponse`). */
export interface PaymentReportActivityDTO {
  activity_id: string;
  /** Fecha regional para mostrar (ej. `"21-sept"`). */
  activity_date: string;
  /** Fecha ISO para ordenar/formatear (puede faltar en respuestas antiguas). */
  activity_date_raw?: string | null;
  activity_type: string;
  duration_hours: number;
  payment_clp: number;
}

/** Fila consolidada por laborante (`PaymentReportItemResponse`). */
export interface PaymentReportItemDTO {
  id_staff: number;
  enrollment_number?: string | null;
  staff_name: string;
  degree_name?: string | null;
  total_activities: number;
  total_hours: number;
  total_payment_clp: number;
  activities: PaymentReportActivityDTO[];
}

/** Respuesta de `GET /reports/payments` (`PaymentReportPreviewResponse`). */
export interface PaymentReportPreviewDTO {
  /** Mes enviado como etiqueta; en modo rango no describe el contenido. */
  month: number;
  /** Año enviado como etiqueta; en modo rango no describe el contenido. */
  year: number;
  /** Fecha inicial efectiva del corte (`YYYY-MM-DD`). */
  start_date?: string | null;
  /** Fecha de término efectiva del corte (`YYYY-MM-DD`). */
  end_date?: string | null;
  total_staff: number;
  total_hours: number;
  total_payment_clp: number;
  items: PaymentReportItemDTO[];
}

/**
 * DTOs de `GET /api/reports/my-kpis?month&year` (router `report_router`, guard
 * `student_staff_guard`: solo laborante aprobado). Espejo del JSON del backend;
 * el dominio `LaboranteKpis` se construye con `toLaboranteKpis`.
 *
 * Semántica (server-side, RF-19):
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
  /** Σ devengado en pesos chilenos. */
  total_payment_clp: number;
}

/** Respuesta de `GET /reports/my-kpis` (`LaboranteKpiResponse`). */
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
