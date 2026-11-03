"use client";

/**
 * Hook de datos de UNA actividad (capa de dominio).
 *
 * Resuelve `GET /activities/{id}` para el side sheet de detalle. Expone la
 * actividad con su estado de carga y distingue "no existe" (404) de un fallo
 * genérico, para que la UI muestre `NotFound` o `ErrorState` según corresponda.
 *
 * El `user` de la sesión sale de `useAuth` (misma dependencia
 * `activities → auth` que `useActivities`; `auth` no importa a este módulo).
 *
 * @example
 * const { activity, loading, error, notFound, refresh } = useActivity(id);
 */
import { useCallback, useEffect, useState } from "react";
import { hasStatus } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "../api";
import type { Activity } from "../types/activity";

export type UseActivityResult = {
  /** Actividad solicitada; `null` mientras carga o si no existe. */
  activity: Activity | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores (incluye el 404, que va en `notFound`). */
  error: string | null;
  /** `true` si el backend respondió 404 (la actividad no existe). */
  notFound: boolean;
  /** Repite la consulta. */
  refresh: () => Promise<void>;
};

export function useActivity(activityId: string | null | undefined): UseActivityResult {
  const { user } = useAuth();

  const [activity, setActivity] = useState<Activity | null>(null);
  // Arranca en `true`: la primera consulta corre en el effect (post-paint).
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const fetchActivity = useCallback(async () => {
    if (!user || !activityId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await activitiesApi.get(user, activityId);
      setActivity(data);
    } catch (err: unknown) {
      console.error("Error al cargar la actividad:", err);
      if (hasStatus(err, 404)) {
        setActivity(null);
        setNotFound(true);
        return;
      }
      setActivity(null);
      setError(
        err instanceof Error ? err.message : "No se pudo cargar la actividad."
      );
    } finally {
      setLoading(false);
    }
  }, [user, activityId]);

  useEffect(() => {
    void fetchActivity();
  }, [fetchActivity]);

  const refresh = useCallback(async () => {
    await fetchActivity();
  }, [fetchActivity]);

  return { activity, loading, error, notFound, refresh };
}
