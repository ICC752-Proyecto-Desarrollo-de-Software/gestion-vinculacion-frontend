"use client";

/**
 * Hook de datos de actividades (capa de dominio).
 *
 * Dado un rango, consulta `GET /activities/` y expone la lista con su estado de 
 * carga. Sirve para la vista del calendario, los dashboards y, más adelante, para 
 * historial o trazabilidad (con rangos/consultas distintos).
 *
 * El `user` de la sesión sale de `useAuth` (misma dependencia `activities → auth`
 * que ya tenía el store; `auth` no importa a este módulo, así que no hay ciclo).
 *
 * @example
 * const { activities, loading, error, createActivity } = useActivities(monthWindow(date));
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "../api";
import {
  notifyActivitiesChanged,
  subscribeActivitiesChanged,
} from "../lib/events";
import type { Activity } from "../types/activity";

export type ActivitiesRange = {
  timeMin?: Date | string;
  timeMax?: Date | string;
};

type UseActivitiesResult = {
  /** Actividades del rango consultado (vacío mientras no haya sesión). */
  activities: Activity[];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Crea la actividad en el backend y la agrega a la lista. Propaga errores al caller. */
  createActivity: (event: Activity) => Promise<Activity>;
  /** Actualiza la actividad y refleja el cambio en la lista. Propaga errores al caller. */
  updateActivity: (activity: Activity) => Promise<Activity>;
  /** Elimina (cancelación lógica) la actividad y la quita de la lista. Propaga errores. */
  removeActivity: (activityId: string) => Promise<void>;
  /** Repite la consulta del rango actual. */
  refresh: () => Promise<void>;
};

/** Normaliza a clave estable para que un objeto rango nuevo en cada render no revalga el efecto. */
function toKey(value?: Date | string): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString() : value;
}

export function useActivities(range?: ActivitiesRange): UseActivitiesResult {
  const { user, session } = useAuth();
  // El laborante solo ve las actividades en las que está asignado (endpoint
  // /application-call/my-activities). El coordinador sigue viendo todas.
  const onlyMine = session?.role === "laborante";
  const timeMin = toKey(range?.timeMin);
  const timeMax = toKey(range?.timeMax);

  const [activities, setActivities] = useState<Activity[]>([]);
  // Arranca en `true`: la primera consulta corre en el effect (post-paint), y
  // sin esto la UI de "vacío" se parpadearía antes de "Cargando…".
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchActivities = useCallback(async () => {
    if (!user) {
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
      const backendEvents = onlyMine
        ? await activitiesApi.listMine(user, {
            timeMin,
            timeMax,
            signal: controller.signal,
          })
        : await activitiesApi.list(user, {
            timeMin,
            timeMax,
            signal: controller.signal,
          });
      if (!controller.signal.aborted) setActivities(backendEvents);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar actividades:", err);
      const msg =
        err instanceof Error ? err.message : "No se pudieron cargar las actividades.";
      setError(msg);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user, onlyMine, timeMin, timeMax]);

  useEffect(() => {
    void fetchActivities();
    return () => abortRef.current?.abort();
  }, [fetchActivities]);

  // Sincroniza las demás instancias del hook (calendario, detalle, /actividades)
  // después de crear, editar o eliminar una actividad.
  useEffect(
    () => subscribeActivitiesChanged(() => void fetchActivities()),
    [fetchActivities],
  );

  const createActivity = useCallback(
    async (activity: Activity): Promise<Activity> => {
      if (!user) throw new Error("Sesión requerida para crear una actividad.");
      setError(null);
      const created = await activitiesApi.create(user, activity, {
        currentUserEmail: user.email || undefined,
      });
      setActivities((prev) => [...prev, created]);
      notifyActivitiesChanged();
      return created;
    },
    [user]
  );

  const updateActivity = useCallback(
    async (activity: Activity): Promise<Activity> => {
      if (!user) throw new Error("Sesión requerida para editar una actividad.");
      if (activity.id == null) {
        throw new Error("La actividad no tiene identificador.");
      }

      setError(null);
      const updated = await activitiesApi.update(
        user,
        String(activity.id),
        activity,
      );
      setActivities((prev) =>
        prev.map((item) =>
          String(item.id) === String(updated.id) ? updated : item,
        ),
      );
      notifyActivitiesChanged();
      return updated;
    },
    [user]
  );

  const removeActivity = useCallback(
    async (activityId: string): Promise<void> => {
      if (!user) {
        throw new Error("Sesión requerida para eliminar una actividad.");
      }

      setError(null);
      await activitiesApi.remove(user, activityId);
      setActivities((prev) =>
        prev.filter((item) => String(item.id) !== activityId),
      );
      notifyActivitiesChanged();
    },
    [user]
  );

  const refresh = useCallback(async () => {
    await fetchActivities();
  }, [fetchActivities]);

  return {
    activities,
    loading,
    error,
    createActivity,
    updateActivity,
    removeActivity,
    refresh,
  };
}
