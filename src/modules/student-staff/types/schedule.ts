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
  subject_code: string;
  subject_name: string;
  block_start_time: string;
  block_end_time: string;
}

export interface StaffAvailabilityResult {
  id_staff: number;
  staff_name: string;
  staff_email: string;
  busy: boolean;
  overlapping_blocks: OverlappingBlockInfo[];
}

export interface AvailabilityCheckRequest {
  start_datetime: string;
  end_datetime: string;
  staff_ids?: number[] | null;
  degree_id?: number | null;
  faculty_id?: number | null;
  year?: number | null;
  semester?: number | null;
}

export interface AvailabilityCheckResponse {
  check_date: string;
  start_time: string;
  end_time: string;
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
