/**
 * Tipos del perfil del laborante (onboarding).
 */

import type { FacultyAlias } from "./degrees.mock";

/**
 * Cuerpo de `POST /student-staff/profile`.
 * Espejo de `StaffProfileCreate` del backend.
 *
 * @property rut - RUT chileno normalizado, sin puntos y con guion (paso 1).
 * @property birth_date - Fecha de nacimiento `YYYY-MM-DD` (paso 1).
 * @property phone - Teléfono de contacto (paso 1; opcional para el backend).
 * @property enrollment_number - Número de matrícula UFRO (paso 2).
 * @property id_degree - Identificador de la carrera en el catálogo (paso 2).
 *
 * El nombre completo no se envía: el backend lo toma del token de Firebase.
 */
export interface StaffProfileCreate {
  rut: string;
  birth_date: string;
  enrollment_number: string;
  id_degree: number;
  phone?: string;
}

/**
 * Estado del perfil del laborante (espejo del enum `StaffProfileStatus`).
 *
 * Un perfil recién creado nace en `"pendiente"` hasta que un coordinador
 * lo aprueba o rechaza.
 */
export type StaffProfileStatus = "sin_perfil" | "pendiente" | "aprobado" | "rechazado";

/** Carrera y facultad del perfil (espejo de `DegreeInfo` del backend). */
export interface DegreeInfo {
  id_degree: number;
  degree_name: string;
  faculty_name?: string | null;
  faculty_alias?: string | null;
}

/**
 * Cuerpo de la respuesta de `POST /student-staff/profile` (201).
 * Espejo de `StaffProfileResponse` del backend.
 *
 * @property id_staff - Identificador del perfil creado.
 * @property user_email - Email del usuario autenticado (desde el token).
 * @property status - Estado del perfil; `"pendiente"` al crearse.
 * @property degree - Carrera elegida con su facultad (derivada de la carrera).
 *
 * Todos los campos marcados `| null` vienen vacíos cuando el backend no
 * tiene el dato (ej. teléfono si no se envió). `birth_date` llega como
 * string ISO `YYYY-MM-DD` (JSON del `date` de Pydantic).
 */
export interface StaffProfileResponse {
  id_staff?: number | null;
  user_email: string;
  user_name?: string | null;
  user_lastname?: string | null;
  user_phone?: string | null;
  status: StaffProfileStatus;
  rut?: string | null;
  birth_date?: string | null;
  enrollment_number?: string | null;
  degree?: DegreeInfo | null;
}

/**
 * Borrador del onboarding: campos acumulados entre pasos.
 *
 * Extiende el cuerpo del backend con datos que solo viven en la UI:
 *
 *  - `faculty`: facultad seleccionada en el paso 2; filtra el listado de
 *    carreras y NO se envía (el backend la deriva de la carrera).
 *  - las partes de la fecha de nacimiento, para persistir un día/mes/año
 *    incompleto sin perder lo tipeado al navegar entre pasos.
 *    `birth_date` se arma recién al enviar.
 */
export type StudentProfileDraft = Partial<StaffProfileCreate> & {
  faculty?: FacultyAlias;
  birth_day?: string;
  birth_month?: string;
  birth_year?: string;
};
