"use client";

/**
 * Lista «Próximas actividades» (regla de dominio de `activities`).
 *
 * Filtra las actividades del rango que **aún no empezaron** (ni están
 * `finalizada`) y las ordena por inicio ascendente. Las que ya empezaron pero
 * no terminaron van a la lista «En curso» (`useInProgressActivities`), y las
 * terminadas a «Recientes» (`useRecentActivities`).
 *
 * Lo comparten `CoordinadorDashboard` y `LaboranteDashboard` (antes la lógica
 * estaba duplicada en ambas vistas).
 *
 * @param activities - Actividades del rango consultado (`useActivities`).
 * @returns Copia filtrada y ordenada; se recalcula solo si cambia la lista
 *   (o el instante de montaje, igual que el `useMemo` original).
 */
import { useMemo } from "react";
import { isActivityFinished, isActivityStarted } from "../lib/date";
import type { Activity } from "../types/activity";

export function useUpcomingActivities(activities: Activity[]): Activity[] {
  return useMemo(() => {
    const ahora = new Date();
    return activities
      .filter(
        (activity) =>
          !isActivityStarted(activity, ahora) &&
          !isActivityFinished(activity, ahora),
      )
      .sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
      );
  }, [activities]);
}
