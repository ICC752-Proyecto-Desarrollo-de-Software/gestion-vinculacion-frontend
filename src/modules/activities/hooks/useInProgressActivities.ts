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
import {
  activityEndMillis,
  isActivityFinished,
  isActivityStarted,
} from "../lib/date";
import type { Activity } from "../types/activity";

export function useInProgressActivities(activities: Activity[]): Activity[] {
  return useMemo(() => {
    const ahora = new Date();
    return activities
      .filter(
        (activity) =>
          isActivityStarted(activity, ahora) &&
          !isActivityFinished(activity, ahora),
      )
      .sort((a, b) => activityEndMillis(a) - activityEndMillis(b));
  }, [activities]);
}
