"use client";

/**
 * Lista «Actividades en curso» (regla de dominio de `activities`).
 *
 * Filtra las actividades que ya empezaron pero aún no terminaron (ni están
 * `finalizada`) y las ordena por fin ascendente: la que termina primero queda
 * arriba. Es el complemento de `useUpcomingActivities` (aún no empezaron) y
 * `useRecentActivities` (ya terminaron).
 *
 * @param activities - Actividades del rango consultado (`useActivities`).
 * @returns Copia filtrada y ordenada; se recalcula solo si cambia la lista.
 */
import { useMemo } from "react";
import { isActivityFinished, isActivityStarted } from "../lib/date";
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

export function useInProgressActivities(activities: Activity[]): Activity[] {
  return useMemo(() => {
    const ahora = new Date();
    return activities
      .filter(
        (activity) =>
          isActivityStarted(activity, ahora) &&
          !isActivityFinished(activity, ahora),
      )
      .sort((a, b) => endMillis(a) - endMillis(b));
  }, [activities]);
}
