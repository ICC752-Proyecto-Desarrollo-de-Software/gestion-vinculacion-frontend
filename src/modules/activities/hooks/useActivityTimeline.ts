"use client";

/**
 * Actividades del coordinador para la línea de tiempo.
 *
 * Consulta `GET /activities/` (el coordinador ve todas; el endpoint no
 * pagina, así que el rango pedido vuelve completo) con una ventana de fechas
 * controlada por la vista. A diferencia de `useActivityHistory`, **no** usa
 * `GET /application-call/my-activities`: ese endpoint es exclusivo del
 * laborante (`student_staff_guard`) y respondería `403` a un coordinador.
 *
 * Se suscribe al evento `vct:activities:changed`, de modo que editar o
 * eliminar una actividad desde el side sheet refresca también esta vista.
 *
 * @example
 * const { activities, loading, error, refresh } = useActivityTimeline(from, to);
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "../api";
import { subscribeActivitiesChanged } from "../lib/events";
import type { Activity } from "../types/activity";

/** Fecha local en `YYYY-MM-DD`; `""` = sin cota (el backend no la envía). */
type LocalDate = string;

type UseActivityTimelineResult = {
  /** Actividades del rango, sin filtrar (los filtros los aplica la vista). */
  activities: Activity[];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite la consulta del rango actual. */
  refresh: () => Promise<void>;
};

/** Inicio local del día (`00:00:00`). */
function startOfDay(date: LocalDate): Date | undefined {
  return date ? new Date(`${date}T00:00:00`) : undefined;
}

/** Fin local del día (`23:59:59.999`), inclusivo. */
function endOfDay(date: LocalDate): Date | undefined {
  return date ? new Date(`${date}T23:59:59.999`) : undefined;
}

/**
 * Listado de actividades por rango para la línea de tiempo del coordinador.
 *
 * @param from - Inicio del rango (`YYYY-MM-DD`); vacío = sin cota inferior.
 * @param to - Fin del rango (`YYYY-MM-DD`); vacío = sin cota superior.
 * @param enabled - `false` (p. ej. rango inválido) = no consultar y dejar la
 *   lista vacía sin estado de error.
 */
export function useActivityTimeline(
  from: LocalDate,
  to: LocalDate,
  enabled = true,
): UseActivityTimelineResult {
  const { user } = useAuth();

  const [activities, setActivities] = useState<Activity[]>([]);
  // Arranca en `true`: la primera consulta corre en el effect (post-paint).
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchActivities = useCallback(async () => {
    if (!user || !enabled) {
      setActivities([]);
      setLoading(false);
      return;
    }
    // Cancela la consulta anterior (p. ej. al cambiar de rango o desmontar).
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const result = await activitiesApi.list(user, {
        timeMin: startOfDay(from),
        timeMax: endOfDay(to),
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setActivities(result);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar la línea de tiempo:", err);
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las actividades.";
      setError(msg);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user, enabled, from, to]);

  useEffect(() => {
    void fetchActivities();
    return () => abortRef.current?.abort();
  }, [fetchActivities]);

  // Tras crear/editar/eliminar una actividad en otra vista (calendario,
  // detalle), vuelve a consultar el rango vigente.
  useEffect(
    () => subscribeActivitiesChanged(() => void fetchActivities()),
    [fetchActivities],
  );

  return { activities, loading, error, refresh: fetchActivities };
}
