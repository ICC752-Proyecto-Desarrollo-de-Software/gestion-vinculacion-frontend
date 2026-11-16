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
import { isActivityFinished } from "../lib/date";
import type { Activity } from "../types/activity";

/** Instante de fin efectivo (o de inicio si no hay `end`), o `NaN` si no se puede parsear. */
function endMillis(activity: Activity): number {
  const raw = activity.end ?? activity.start;
  if (!raw.includes("T")) {
    const [y, m, d] = raw.split("-").map(Number);
    if (!y || !m || !d) return Number.NaN;
    // Día completo: fin al final de ese día en hora local (día inclusivo).
    return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }
  const date = new Date(raw);
  return date.getTime();
}

export function useRecentActivities(activities: Activity[]): Activity[] {
  return useMemo(() => {
    const ahora = new Date();
    return activities
      .filter((activity) => isActivityFinished(activity, ahora))
      .sort((a, b) => endMillis(b) - endMillis(a));
  }, [activities]);
}
