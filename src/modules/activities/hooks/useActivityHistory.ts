"use client";

/**
 * Historial de actividades asistidas del laborante (regla de dominio).
 *
 * Cruza `GET /application-call/my-activities` (estado de asistencia) con
 * `GET /activities/` (fechas, tipo, tarifa) usando `listMineDetailed`, y
 * devuelve solo las actividades **ya terminadas** con las métricas de RF-19:
 *
 * - `hours`: duración exacta de los DTOs en horas, redondeada a 2 decimales.
 * - `payment`: tarifa horaria × horas exactas (redondeo HALF_UP); 0 sin tarifa.
 *
 * Las canceladas las excluye el backend; las futuras las filtra `isActivityFinished`.
 *
 * @example
 * const { rows, loading, error, refresh } = useActivityHistory();
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "../api";
import type { AssignedActivity } from "../api";
import {
  activityEndMillis,
  activityStartMillis,
  isActivityFinished,
} from "../lib/date";
import type { Activity } from "../types/activity";

/** Estado de confirmación de asistencia (espejo de `attended` en el backend). */
export type AttendanceState = "confirmed" | "absent" | "pending";

/** Fila del listado de actividades asistidas. */
export type HistoryRow = {
  activity: Activity;
  attendance: AttendanceState;
  /** Duración en horas, redondeada a 2 decimales (regla RF-19). */
  hours: number;
  /** Honorarios devengados en CLP (tarifa × horas exactas). 0 si no hay tarifa. */
  payment: number;
};

type UseActivityHistoryResult = {
  /** Actividades terminadas con sus métricas, de la más reciente a la más antigua. */
  rows: HistoryRow[];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite la consulta del historial. */
  refresh: () => Promise<void>;
};

const HOUR_MS = 3_600_000;

/** `attended` del backend → estado de confirmación de la UI. */
function toAttendanceState(attended: boolean | null): AttendanceState {
  if (attended === true) return "confirmed";
  if (attended === false) return "absent";
  return "pending";
}

/**
 * Duración exacta en ms: la de los DTOs (`durationMs`); si faltara, se deriva
 * de `start`/`end` con las reglas de día completo de `lib/date`.
 */
function durationMsOf(activity: Activity): number {
  if (typeof activity.durationMs === "number") return activity.durationMs;

  const start = activityStartMillis(activity);
  const end = activityEndMillis(activity);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.max(0, end - start);
}

export function useActivityHistory(): UseActivityHistoryResult {
  const { user } = useAuth();

  const [assigned, setAssigned] = useState<AssignedActivity[]>([]);
  // Arranca en `true`: la primera consulta corre en el effect (post-paint).
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    // Cancela la consulta anterior (p. ej. al desmontar o re-consultar).
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const result = await activitiesApi.listMineDetailed(user, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setAssigned(result);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar el historial de actividades:", err);
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudo cargar el historial de actividades.";
      setError(msg);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchHistory();
    return () => abortRef.current?.abort();
  }, [fetchHistory]);

  const rows = useMemo<HistoryRow[]>(
    () =>
      assigned
        .filter(({ activity }) => isActivityFinished(activity))
        .map(({ activity, attended }) => {
          const exactHours = durationMsOf(activity) / HOUR_MS;
          return {
            activity,
            attendance: toAttendanceState(attended),
            hours: Math.round(exactHours * 100) / 100,
            payment:
              activity.hourlyPayment && exactHours > 0
                ? Math.round(activity.hourlyPayment * exactHours)
                : 0,
          };
        })
        .sort(
          (a, b) => activityEndMillis(b.activity) - activityEndMillis(a.activity),
        ),
    [assigned],
  );

  return { rows, loading, error, refresh: fetchHistory };
}
