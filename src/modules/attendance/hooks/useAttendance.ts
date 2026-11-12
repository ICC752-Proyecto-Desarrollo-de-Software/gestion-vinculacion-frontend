"use client";

/**
 * Hook de datos del registro de asistencia de UNA actividad.
 *
 * Carga `GET /activities/{id}/attendance` al abrir el modal y guarda los
 * cambios con un único PATCH por lote. Usa `AbortController` para no actualizar
 * estado después de cerrar o cambiar de actividad.
 *
 * @example
 * const { data, loading, error, saving, saveError, save } = useAttendance(id);
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";

import { attendanceApi } from "../api";
import { applyAttendanceUpdates } from "../lib/attendance";
import type { ActivityAttendance, AttendanceUpdate } from "../types/attendance";

export interface UseAttendanceResult {
  /** Asistencia cargada; `null` mientras carga o si no hay actividad. */
  data: ActivityAttendance | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Fallo de carga; `null` si no hubo error. */
  error: string | null;
  /** `true` mientras el PATCH está en vuelo. */
  saving: boolean;
  /** Fallo del último guardado; `null` si no hubo error. */
  saveError: string | null;
  /** Repite la consulta de la actividad actual. */
  refresh: () => Promise<void>;
  /** Guarda solo las filas modificadas. Propaga el error al caller. */
  save: (updates: AttendanceUpdate[]) => Promise<void>;
}

export function useAttendance(
  activityId: string | null,
): UseAttendanceResult {
  const { user } = useAuth();

  const [data, setData] = useState<ActivityAttendance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchAttendance = useCallback(async () => {
    if (!user || !activityId) {
      abortRef.current?.abort();
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    // Evita mostrar la actividad anterior mientras llega la nueva.
    setData(null);

    try {
      const result = await attendanceApi.get(user, activityId, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setData(result);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar la asistencia:", err);
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la asistencia.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user, activityId]);

  useEffect(() => {
    void fetchAttendance();
    return () => abortRef.current?.abort();
  }, [fetchAttendance]);

  const refresh = useCallback(async () => {
    await fetchAttendance();
  }, [fetchAttendance]);

  const save = useCallback(
    async (updates: AttendanceUpdate[]): Promise<void> => {
      if (!user || !activityId) {
        throw new Error("Sesión requerida para guardar la asistencia.");
      }
      if (updates.length === 0) return;

      setSaving(true);
      setSaveError(null);

      try {
        const response = await attendanceApi.update(user, activityId, updates);
        setData((current) =>
          current
            ? applyAttendanceUpdates(current, response, updates)
            : response,
        );
      } catch (err: unknown) {
        console.error("Error al guardar la asistencia:", err);
        setSaveError(
          err instanceof Error
            ? err.message
            : "No se pudo guardar la asistencia.",
        );
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [user, activityId],
  );

  return { data, loading, error, saving, saveError, refresh, save };
}
