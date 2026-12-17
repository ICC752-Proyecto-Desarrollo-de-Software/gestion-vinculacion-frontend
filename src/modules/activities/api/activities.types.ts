import type { User } from "firebase/auth";

import type { Activity } from "@/modules/activities/types/activity";

/** Evento que aún no existe en el backend (no tiene `id`). */
export type NewActivity = Omit<Activity, "id">;

export interface ListActivitiesOptions {
  timeMin?: Date | string;
  timeMax?: Date | string;
  /**
   * Permite cancelar la petición (p. ej. el `signal` que entrega TanStack
   * Query o el de un `AbortController` al desmontar). En los listados con
   * dedup, cancela solo cuando se suelta el último consumidor
   * (ver `src/lib/api/inflight.ts`).
   */
  signal?: AbortSignal;
}

/**
 * Asignación del laborante a una actividad, con su estado de asistencia.
 * Es la fila del historial de actividades asistidas.
 */
export interface AssignedActivity {
  activity: Activity;
  /** `null` = sin registrar; `true` = asistió; `false` = no asistió o se dio de baja. */
  attended: boolean | null;
  /** ISO 8601: cuándo se asignó al laborante. */
  assignedAt: string;
  /** Estado de la convocatoria asociada; `null` si la asignación fue directa. */
  callStatus: "abierta" | "cerrada" | null;
}

export interface CreateActivityOptions {
  /** Si se indica, se garantiza que este email esté en la lista de asistentes. */
  currentUserEmail?: string;
}

/**
 * Contrato de la API de actividades.
 * Lo implementan `activities.api.ts` (backend real) y `activities.mock.ts` (simulado).
 * La UI solo conoce `Activity`; los DTOs del backend quedan encapsulados.
 */
export interface ActivitiesApi {
  /** GET /activities/ */
  list(user: User, options?: ListActivitiesOptions): Promise<Activity[]>;

  /**
   * GET /application-call/my-activities — actividades en las que el laborante
   * autenticado está asignado. Debe usarlo solo el rol `laborante`.
   */
  listMine(user: User, options?: ListActivitiesOptions): Promise<Activity[]>;

  /**
   * Igual que `listMine` pero con el estado de asistencia de cada actividad
   * (`attended`), para el historial de actividades asistidas.
   */
  listMineDetailed(
    user: User,
    options?: ListActivitiesOptions,
  ): Promise<AssignedActivity[]>;

  /** GET /activities/{id_activity}. Detalle completo (estado, responsable, etc.). */
  get(user: User, activityId: string): Promise<Activity>;

  /** POST /activities/. Requiere rol de Coordinador. */
  create(
    user: User,
    activity: NewActivity,
    options?: CreateActivityOptions,
  ): Promise<Activity>;

  /** PATCH /activities/{id_activity}. Requiere rol de Coordinador. */
  update(user: User, activityId: string, activity: Activity): Promise<Activity>;

  /** DELETE /activities/{id_activity}. Requiere rol de Coordinador (cancelación lógica). */
  remove(user: User, eventId: string): Promise<void>;
}
