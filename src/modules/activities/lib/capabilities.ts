/**
 * Capacidades de una actividad según su periodo.
 *
 * Regla de negocio:
 *  - **Futura**: se puede editar y eliminar.
 *  - **En curso**: se puede editar, pero no eliminar.
 *  - **Pasada**: no se puede editar ni eliminar.
 *
 * El periodo se deriva de las fechas (`isActivityStarted`/`isActivityFinished`)
 * y no solo de `status`, para que una actividad `programada` cuya fecha ya
 * pasó se trate como pasada.
 */

import type { Activity } from "../types/activity";
import { isActivityFinished, isActivityStarted } from "./date";

/** Periodo de una actividad respecto de `now`. */
export type ActivityPeriod = "futura" | "en_curso" | "pasada";

/** Clasifica la actividad como futura, en curso o pasada. */
export function activityPeriod(
  activity: Activity,
  now: Date = new Date(),
): ActivityPeriod {
  if (isActivityFinished(activity, now)) return "pasada";
  if (isActivityStarted(activity, now)) return "en_curso";
  return "futura";
}

/** El coordinador puede editar actividades futuras y en curso. */
export function canEditActivity(
  activity: Activity,
  now: Date = new Date(),
): boolean {
  return activityPeriod(activity, now) !== "pasada";
}

/** El coordinador solo puede eliminar actividades futuras. */
export function canDeleteActivity(
  activity: Activity,
  now: Date = new Date(),
): boolean {
  return activityPeriod(activity, now) === "futura";
}
