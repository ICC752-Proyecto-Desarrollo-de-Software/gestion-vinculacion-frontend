"use client";

/**
 * Hook de datos de los KPIs personales del laborante (capa de dashboard).
 *
 * Consulta `GET /reports/my-kpis` para el mes seleccionado en el calendario
 * (`useCalendarState`, misma fecha que "Próximas actividades"). El backend
 * devuelve `current` + `previous` en una sola respuesta, así que el delta
 * porcentual se arma aquí y `Kpi` solo lo renderiza.
 *
 * `direction` lo decide la capa de datos por el signo: en los 3 KPIs subir es
 * bueno (más actividades, más horas, más ingresos). Con `previous = 0` el
 * componente `Kpi` muestra cambio absoluto en vez de porcentaje.
 *
 * @example
 * const { kpis, loading, error } = useLaboranteKpis();
 */

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import { reportsApi } from "@/modules/reports/api";
import type { LaboranteKpis, KpiPeriod } from "@/modules/reports/api";
import type { KpiDelta } from "@/components/ui/Kpi/Kpi";

/** Una tarjeta lista para `Kpi`: valor crudo + comparación contra el mes previo. */
export type LaboranteKpiMetric = {
  value: number;
  delta: KpiDelta;
};

export type LaboranteKpiMetrics = {
  /** Actividades con `attended === true` en el mes. */
  activities: LaboranteKpiMetric;
  /** Σ horas de esas actividades. */
  hours: LaboranteKpiMetric;
  /** Σ ingresos reportados por esas actividades (CLP). */
  income: LaboranteKpiMetric;
};

type UseLaboranteKpisResult = {
  /** Métricas armadas; `null` mientras no haya respuesta. */
  kpis: LaboranteKpiMetrics | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite la consulta del mes actual. */
  refresh: () => Promise<void>;
};

/** Compara `current` vs `previous`: subió → positive, bajó → negative, igual → neutral. */
function toDelta(current: number, previous: number, label = "VS mes anterior"): KpiDelta {
  const direction =
    current > previous ? "positive" : current < previous ? "negative" : "neutral";
  return { value: current, previous, direction, label };
}

/** Convierte el período del backend en las 3 métricas con su delta. */
function buildMetrics(periods: LaboranteKpis): LaboranteKpiMetrics {
  const map = (pick: (p: KpiPeriod) => number): LaboranteKpiMetric => ({
    value: pick(periods.current),
    delta: toDelta(pick(periods.current), pick(periods.previous)),
  });

  return {
    activities: map((p) => p.activitiesAttended),
    hours: map((p) => p.totalHours),
    income: map((p) => p.totalPaymentClp),
  };
}

export function useLaboranteKpis(): UseLaboranteKpisResult {
  const { user } = useAuth();
  // Mes visible en el calendario: los KPIs siguen la navegación de la página.
  const { date } = useCalendarState();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  const [kpis, setKpis] = useState<LaboranteKpiMetrics | null>(null);
  // Arranca en `true`: la primera consulta corre en el effect (post-paint).
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKpis = useCallback(async () => {
    if (!user) {
      setKpis(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await reportsApi.getMyKpis(user, month, year);
      setKpis(buildMetrics(data));
    } catch (err: unknown) {
      console.error("Error al cargar KPIs:", err);
      const msg = err instanceof Error ? err.message : "No se pudieron cargar los KPIs.";
      setError(msg);
      setKpis(null);
    } finally {
      setLoading(false);
    }
  }, [user, month, year]);

  useEffect(() => {
    void fetchKpis();
  }, [fetchKpis]);

  const refresh = useCallback(async () => {
    await fetchKpis();
  }, [fetchKpis]);

  return { kpis, loading, error, refresh };
}
