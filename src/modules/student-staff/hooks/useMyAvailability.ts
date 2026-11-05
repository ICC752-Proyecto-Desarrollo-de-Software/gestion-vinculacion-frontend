"use client";

/**
 * Hook del horario académico del laborante autenticado.
 *
 * Consulta `GET /student-staff/availability` para el periodo académico
 * vigente (derivado de la fecha actual con `getCurrentAcademicPeriod`,
 * salvo que se pase otro) y expone los bloques con su estado de carga.
 *
 * Lo usa `LaboranteDashboard`: de ahí el horario baja por props al card
 * `AcademicSchedule` y al de `ScheduleComment` (una sola petición para
 * toda la página). Expone además `period` y `setSchedule` para que el
 * comentario pueda mutarse (`PATCH`/`DELETE …/availability/comment`) sin
 * repetir el GET.
 *
 * Estados:
 *  - `loading`: petición en curso (arranca en `true` para no parpadear
 *    el estado "vacío" antes de la primera respuesta).
 *  - sin error + `schedule: null`: respondió 404 — aún no hay horario
 *    para el periodo (caso normal, no es un fallo).
 *  - `error`: red caída o error del backend distinto de 404; `schedule`
 *    queda en `null`.
 *
 * @example
 * const { schedule, loading, error, refresh, period, setSchedule } = useMyAvailability();
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { hasStatus } from "@/lib/api/errors";
import { studentStaffApi } from "../api";
import { getCurrentAcademicPeriod } from "../lib/period";
import type { AcademicScheduleResponse } from "../types/schedule";

type UseMyAvailabilityResult = {
  /** Horario del periodo; `null` si aún no existe o hubo error. */
  schedule: AcademicScheduleResponse | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores (ni 404). */
  error: string | null;
  /** Repite la consulta del periodo actual. */
  refresh: () => Promise<void>;
  /** Periodo consultado (año + semestre): necesario para mutar ese mismo horario. */
  period: { year: number; semester: number };
  /**
   * Sobrescribe el horario en memoria con la respuesta de una mutación
   * (`PATCH`/`DELETE /availability/comment`): evita un refetch extra.
   */
  setSchedule: (schedule: AcademicScheduleResponse | null) => void;
};

/**
 * @param period - Periodo a consultar; por defecto el vigente
 *   (`getCurrentAcademicPeriod()`).
 */
export function useMyAvailability(
  period: { year: number; semester: number } = getCurrentAcademicPeriod(),
): UseMyAvailabilityResult {
  const { user } = useAuth();
  const { year, semester } = period;

  const [schedule, setSchedule] = useState<AcademicScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedule = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await studentStaffApi.getMyAvailability(user, year, semester);
      setSchedule(data);
    } catch (err: unknown) {
      if (hasStatus(err, 404)) {
        // Sin horario para el periodo: caso normal (todavía no se subió),
        // no un fallo.
        setSchedule(null);
      } else {
        console.error("Error al cargar el horario:", err);
        setSchedule(null);
        setError(err instanceof Error ? err.message : "No se pudo cargar tu horario.");
      }
    } finally {
      setLoading(false);
    }
  }, [user, year, semester]);

  useEffect(() => {
    void fetchSchedule();
  }, [fetchSchedule]);

  const refresh = useCallback(async () => {
    await fetchSchedule();
  }, [fetchSchedule]);

  return {
    schedule,
    loading,
    error,
    refresh,
    period: { year, semester },
    setSchedule,
  };
}
