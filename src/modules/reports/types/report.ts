/**
 * Tipos de dominio del módulo `reports` (Informes y Liquidación de Pagos).
 *
 * Son la forma que consumen hooks y componentes. No reflejan el JSON del
 * backend: eso vive en `api/reports.dto.ts` y se convierte con
 * `api/reports.mapper.ts`.
 */

/** Actividad asistida por un laborante dentro del reporte de pagos. */
export interface StaffActivityReport {
  /** Identificador de la actividad en el backend. */
  activityId: string;
  /** Fecha regional que entrega el backend (ej. `"21-sept"`). */
  activityDateLabel: string;
  /** Fecha ISO (`YYYY-MM-DD`) para ordenar o formatear si se necesita. */
  activityDateRaw: string;
  /** Tipo de actividad (ej. `"charla"`). */
  activityType: string;
  /** Duración calculada por el backend. */
  durationHours: number;
  /** Pago calculado por el backend. */
  paymentClp: number;
}

/**
 * Fila consolidada por laborante.
 *
 * `rut` es un dato de presentación que se completa al cruzar la fila con el
 * directorio de laborantes; el backend no lo entrega en el reporte.
 */
export interface StaffPaymentRow {
  idStaff: number;
  rut: string | null;
  name: string;
  degreeName: string;
  totalActivities: number;
  totalHours: number;
  totalPaymentClp: number;
  activities: StaffActivityReport[];
}

/** Reporte consolidado de pagos de un periodo. */
export interface PaymentReport {
  month: number;
  year: number;
  totalStaff: number;
  totalHours: number;
  totalPaymentClp: number;
  items: StaffPaymentRow[];
}

/** Periodo seleccionado en la vista (mes 1–12 y año). */
export interface ReportPeriod {
  month: number;
  year: number;
}
