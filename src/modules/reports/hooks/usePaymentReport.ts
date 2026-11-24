"use client";

/**
 * Hook de carga del reporte consolidado de pagos de un rango de fechas.
 *
 * Cancela la petición anterior al cambiar de rango con `AbortController` y
 * expone `refresh` para el botón de reintento. Un rango nulo o inválido no
 * dispara consulta: espera a que la vista lo resuelva.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";

import { reportsApi } from "../api";
import { monthYearOf, validateRange } from "../lib/reports";
import type { PaymentReport, ReportRange } from "../types/report";

export interface UsePaymentReportResult {
  /** Reporte cargado; `null` mientras carga o si el rango no tiene datos. */
  report: PaymentReport | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Fallo de carga; `null` si no hubo error. */
  error: string | null;
  /** Repite la consulta del rango actual. */
  refresh: () => Promise<void>;
}

export function usePaymentReport(
  range: ReportRange | null,
): UsePaymentReportResult {
  const { user } = useAuth();

  const [report, setReport] = useState<PaymentReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const startDate = range?.startDate ?? null;
  const endDate = range?.endDate ?? null;
  const invalid = !range || validateRange(range) !== null;

  const fetchReport = useCallback(async () => {
    if (!user || !startDate || !endDate || invalid) {
      abortRef.current?.abort();
      setReport(null);
      setLoading(false);
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setReport(null);

    try {
      const { month, year } = monthYearOf(startDate);
      const result = await reportsApi.getPaymentReport(
        user,
        { month, year, startDate, endDate },
        { signal: controller.signal },
      );
      if (!controller.signal.aborted) setReport(result);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar el informe de pagos:", err);
      setReport(null);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el informe de pagos.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user, startDate, endDate, invalid]);

  useEffect(() => {
    void fetchReport();
    return () => abortRef.current?.abort();
  }, [fetchReport]);

  const refresh = useCallback(async () => {
    await fetchReport();
  }, [fetchReport]);

  return { report, loading, error, refresh };
}
