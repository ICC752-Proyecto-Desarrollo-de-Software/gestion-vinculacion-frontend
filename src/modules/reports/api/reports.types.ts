import type { User } from "firebase/auth";

/** Consolidado de KPIs de un mes. */
export interface KpiPeriod {
  /** Actividades con asistencia confirmada en el periodo. */
  activitiesAttended: number;
  /** Σ duración en horas (2 decimales). */
  totalHours: number;
  /** Σ de lo devengado en pesos chilenos. */
  totalPaymentClp: number;
}

/** KPIs personales del laborante para el mes consultado y el anterior. */
export interface LaboranteKpis {
  /** Mes consultado (1-12). */
  month: number;
  /** Año consultado. */
  year: number;
  /** Mes consultado. */
  current: KpiPeriod;
  /** Mes cronológico anterior (zeros si no hubo actividad). */
  previous: KpiPeriod;
}

/**
 * Contrato de la API de reportería.
 * Lo implementan `reports.api.ts` (backend real) y `reports.mock.ts` (simulado).
 */
export interface ReportsApi {
  /**
   * GET /reports/my-kpis — KPIs personales (actividades, horas, ingresos)
   * del mes indicado + mes anterior. Solo laborante aprobado (403 si no).
   * Sin `month`/`year` el backend usa el mes actual en Santiago.
   */
  getMyKpis(
    user: User,
    month?: number,
    year?: number,
    signal?: AbortSignal,
  ): Promise<LaboranteKpis>;
}
