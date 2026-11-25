/**
 * Mappers entre los DTOs del backend y el `Activity` que usa la UI.
 *
 * Son funciones puras (sin red ni estado), por lo que son fáciles de testear.
 *
 * NOTA: la lógica de "día completo" se conserva tal como estaba en `lib/api.ts`.
 * Tiene dos puntos frágiles que conviene resolver con el backend (ver TODO abajo).
 */


import type { Activity } from "@/modules/activities/types/activity";

import type {
  ActivityCreateDTO,
  ActivityDTO,
  ActivityUpdateDTO,
} from "./activities.dto";
import type { NewActivity } from "./activities.types";

const ONE_HOUR_MS = 60 * 60 * 1000;

const pad = (n: number): string => String(n).padStart(2, "0");

/** Formatea una fecha en hora local: `YYYY-MM-DD` (día completo) o `YYYY-MM-DDTHH:mm`. */
function toLocalCalendarString(date: Date, isAllDay: boolean): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return isAllDay ? day : `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const isMidnight = (date: Date): boolean => date.getHours() === 0 && date.getMinutes() === 0;

/**
 * Backend → UI.
 *
 * TODO: detectar "todo el día" por medianoche exacta es frágil. Lo ideal es que el
 * backend exponga un campo `is_all_day`.
 */
export function toActivity(dto: ActivityDTO): Activity {
  const startDate = new Date(dto.start_datetime);
  const endDate = new Date(dto.end_datetime);

  const isAllDay =
    isMidnight(startDate) && isMidnight(endDate) && endDate.getTime() > startDate.getTime();

  return {
    id: dto.id_activity,
    title: dto.title || "(Sin título)",
    start: toLocalCalendarString(startDate, isAllDay),
    end: toLocalCalendarString(endDate, isAllDay),
    description: dto.description ?? undefined,
    location: dto.location ?? undefined,
    color: dto.color ?? undefined,
    attendees: dto.attendees ?? [],
    htmlLink: dto.html_link ?? undefined,
    activityType: dto.activity_type,
    status: dto.activity_status,
    coordinatorName: dto.coordinator_name ?? undefined,
    coordinatorEmail: dto.coordinator_email ?? undefined,
    hourlyPayment: dto.activity_hourly_payment ?? undefined,
    // Duración exacta de los DTOs (base de horas/pago, RF-19); no depende del
    // detectado "todo el día", que puede colapsar `start`/`end` a fecha pura.
    durationMs: Math.max(0, endDate.getTime() - startDate.getTime()),
  };
}

/**
 * Calcula el rango ISO (UTC) que se envía al backend.
 *
 * TODO: en Google Calendar la fecha final de una actividad de día completo es
 * *exclusiva*. Hoy se envía `T23:59:59` del último día, lo que al volver a leerlo
 * no se detecta como "todo el día". Revisar con casos reales.
 */
function toIsoRange(activity: NewActivity): { start: string; end: string } {
  const isAllDay = !activity.start.includes("T");

  if (isAllDay) {
    const lastDay = activity.end || activity.start;
    return {
      start: new Date(`${activity.start}T00:00:00`).toISOString(),
      end: new Date(`${lastDay}T23:59:59`).toISOString(),
    };
  }

  const start = new Date(activity.start);
  const end = activity.end ? new Date(activity.end) : new Date(start.getTime() + ONE_HOUR_MS);
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * UI → Backend (cuerpo de `POST /activities/`).
 * Si se indica `currentUserEmail`, garantiza que el creador esté en `attendees`.
 * `activityType` es obligatorio en el backend; si la UI no lo envía se usa "otros".
 */
export function toCreateDto(
  activity: NewActivity,
  currentUserEmail?: string,
): ActivityCreateDTO {
  const { start, end } = toIsoRange(activity);

  const attendees = [...(activity.attendees ?? [])];
  if (currentUserEmail && !attendees.includes(currentUserEmail)) {
    attendees.push(currentUserEmail);
  }

  return {
    title: activity.title,
    description: activity.description || null,
    location: activity.location || null,
    start_datetime: start,
    end_datetime: end,
    activity_type: activity.activityType ?? "otros",
    attendees,
    activity_hourly_payment: activity.hourlyPayment ?? null,
  };
}

/**
 * UI → Backend (cuerpo de `PATCH /activities/{id}`).
 *
 * Solo se envían los campos que el formulario de edición puede modificar y que
 * acepta `ActivityUpdate`. `color` queda fuera a propósito: el backend no lo
 * soporta en la actualización.
 */
export function toUpdateDto(activity: Activity): ActivityUpdateDTO {
  const { start, end } = toIsoRange(activity);

  return {
    title: activity.title,
    description: activity.description?.trim() || null,
    location: activity.location ?? null,
    start_datetime: start,
    end_datetime: end,
    activity_type: activity.activityType ?? "otros",
    activity_hourly_payment: activity.hourlyPayment ?? null,
    attendees: [...(activity.attendees ?? [])],
  };
}
