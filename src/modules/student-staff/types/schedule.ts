/**
 * Tipos de la disponibilidad horaria del laborante (onboarding y dashboard).
 *
 * Espejos de `ClassBlockResponse` y `AcademicScheduleResponse` del backend
 * (`app/modules/student_staff/schemas/schedule_schema.py`).
 */

/** Un bloque de clase ocupado del horario. */
export interface ClassBlock {
  /** Identificador único del bloque. */
  id_block: number;
  /** ID del horario académico al que pertenece. */
  block_id_schedule: number;
  /** Día de la semana según ISO 8601 (1=Lunes … 7=Domingo). */
  block_weekday: number;
  /** Hora de inicio (`HH:MM:SS`), desde el `time` de Pydantic. */
  block_start_time: string;
  /** Hora de término (`HH:MM:SS`); siempre posterior al inicio. */
  block_end_time: string;
  block_subject_name: string;
  block_subject_code: string;
}

/** Resultado individual del chequeo de disponibilidad. */
export interface OverlappingBlockInfo {
  /** Código de la asignatura del bloque que genera el traslape. */
  block_subject_code: string;
  /** Nombre de la asignatura del bloque que genera el traslape. */
  block_subject_name: string;
  /** Día de la semana ISO 8601 (1=Lunes … 7=Domingo). */
  block_weekday: number;
  /** Hora de inicio del bloque (`HH:MM:SS`). */
  block_start_time: string;
  /** Hora de término del bloque (`HH:MM:SS`). */
  block_end_time: string;
}

/** Resultado por laborante de `POST /student-staff/availability/check`. */
export interface StaffAvailabilityResult {
  id_staff: number;
  staff_name?: string | null;
  staff_email?: string | null;
  /** `false` si el laborante no tiene horario registrado para el periodo. */
  has_schedule: boolean;
  /** `true` si presenta al menos un traslape en el rango consultado. */
  is_busy: boolean;
  overlapping_blocks: OverlappingBlockInfo[];
}

export interface AvailabilityCheckRequest {
  start_datetime: string;
  end_datetime: string;
  staff_ids?: number[] | null;
  degree_ids?: number[] | null;
  faculty_ids?: number[] | null;
  year?: number | null;
  semester?: number | null;
}

/** Respuesta de `POST /student-staff/availability/check`. */
export interface AvailabilityCheckResponse {
  start_datetime: string;
  end_datetime: string;
  year: number;
  semester: number;
  results: StaffAvailabilityResult[];
  missing_staff_ids: number[];
}

/**
 * Horario académico de un laborante para un periodo (año + semestre).
 *
 * Es la respuesta de `GET/POST/PUT /student-staff/availability`.
 */
export interface AcademicScheduleResponse {
  id_schedule: number;
  schedule_id_staff: number;
  /** Semestre académico (1 o 2). */
  schedule_semester: number;
  /** Año académico (ej: 2026). */
  schedule_year: number;
  /** Fecha y hora de carga (ISO 8601). */
  schedule_uploaded_at: string;
  schedule_comments: string | null;
  /** Bloques ocupados; vacío si la planilla no traía clases. */
  class_blocks: ClassBlock[];
}
