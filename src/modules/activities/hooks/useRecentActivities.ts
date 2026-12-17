"use client";

/**
 * Lista «Actividades recientes» (regla de dominio de `activities`).
 *
 * Filtra las actividades del rango que ya terminaron (fecha pasada o estado
 * `finalizada`) y las ordena por fin descendente: la más reciente queda
 * arriba. Es el complemento de `useUpcomingActivities` y
 * `useInProgressActivities`.
 *
 * @param activities - Actividades del rango consultado (`useActivities`).
 * @returns Copia filtrada y ordenada; se recalcula solo si cambia la lista.
 */
import { useMemo } from "react";
import { activityEndMillis, isActivityFinished } from "../lib/date";
import type { Activity } from "../types/activity";

export function useRecentActivities(activities: Activity[]): Activity[] {
  return useMemo(() => {
    const ahora = new Date();
    return activities
      .filter((activity) => isActivityFinished(activity, ahora))
      .sort((a, b) => activityEndMillis(b) - activityEndMillis(a));
  }, [activities]);
}
