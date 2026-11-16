/**
 * Tipos de dominio de actividades.
 *
 * Es el modelo compartido por **todas** las vistas (calendario, historial,
 * trazabilidad, inicio): ninguna de ellas debe importar la vista del
 * calendario para conocer la actividad, solo este módulo.
 */

/** Tipo de actividad. Valores del enum `ActivityType` del backend. */
export type ActivityType =
  | "charla"
  | "feria"
  | "taller_vocacional"
  | "conversatorio"
  | "pasantia"
  | "otros";

/** Opciones del selector de tipo, en el mismo orden que las muestra el backend. */
export const ACTIVITY_TYPES: readonly ActivityType[] = [
  "charla",
  "feria",
  "taller_vocacional",
  "conversatorio",
  "pasantia",
  "otros",
];

/** Etiquetas en español de cada `ActivityType` (solo presentación; el backend recibe el valor). */
export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  charla: "Charla",
  feria: "Feria",
  taller_vocacional: "Taller Vocacional",
  conversatorio: "Conversatorio",
  pasantia: "Pasantía",
  otros: "Otros",
};

/** Estado de la actividad. Valores del enum `ActivityStatus` del backend. */
export type ActivityStatus = "programada" | "finalizada" | "cancelada";

/** Etiquetas en español de cada `ActivityStatus` (solo presentación). */
export const ACTIVITY_STATUS_LABELS: Record<ActivityStatus, string> = {
  programada: "Programada",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

/** Actividad tal como la consume la UI (tras el mapper desde los DTOs). */
export interface Activity {
  id?: string | number;
  title: string;
  /** "YYYY-MM-DD" for an all-day event, "YYYY-MM-DDTHH:mm" for a timed one. */
  start: string;
  /** Same format as `start`. For all-day events the end date is inclusive. */
  end?: string;
  description?: string;
  /** Any CSS color. Defaults to a rotating palette. */
  color?: string;
  location?: string;
  attendees?: string[];
  htmlLink?: string;
  /** Requerido por el backend al crear (`POST /activities/`). */
  activityType?: ActivityType;
  /** Estado actual de la actividad (baja lógica: el listado excluye canceladas). */
  status?: ActivityStatus;
  /** Responsable de la actividad (solo lectura; lo entrega el backend). */
  coordinatorName?: string;
  coordinatorEmail?: string;
  /** Valor en CLP por hora de trabajo en la actividad, si corresponde. */
  hourlyPayment?: number;
  /**
   * Duración exacta en milisegundos según los DTOs del backend
   * (`end_datetime − start_datetime`). Es la base de las horas y del pago
   * devengado (RF-19); el mapper la calcula porque `start`/`end` pueden
   * colapsar a fecha pura y perder la hora.
   */
  durationMs?: number;
}

