/**
 * DTOs del reporte de pagos: espejo exacto del JSON del backend (`snake_case`).
 *
 * Endpoints reales:
 *  - GET /api/reports/payments?month=&year=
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
  month: number;
  year: number;
  total_staff: number;
  total_hours: number;
  total_payment_clp: number;
  items: PaymentReportItemDTO[];
}
