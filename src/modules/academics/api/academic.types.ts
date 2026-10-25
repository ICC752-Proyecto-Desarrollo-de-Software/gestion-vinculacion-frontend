/**
 * Contrato de la API del catálogo académico (facultades y carreras).
 * Espeja los schemas `FacultyResponse` y `DegreeResponse` del backend
 * (`GET /academic/faculties` y `GET /academic/degrees`).
 */

import type { User } from "firebase/auth";

/** Facultad universitaria (espejo de `FacultyResponse`). */
export interface Faculty {
  /** Identificador de la facultad. */
  id_faculty: number;
  /** Nombre formal de la facultad. */
  faculty_name: string;
  /** Sigla (ej: `FICA`). */
  faculty_alias?: string | null;
}

/** Carrera universitaria con su facultad asociada (espejo de `DegreeResponse`). */
export interface Degree {
  /** Identificador de la carrera (el que espera `POST /student-staff/profile`). */
  id_degree: number;
  /** Nombre formal de la carrera. */
  degree_name: string;
  /** Facultad a la que pertenece. */
  id_faculty: number;
  /** Nombre de la facultad (denormalizado en la respuesta). */
  faculty_name?: string | null;
  /** Sigla de la facultad (denormalizada en la respuesta). */
  faculty_alias?: string | null;
}

/**
 * Contrato de la API del catálogo académico.
 * Lo implementan `academic.api.ts` (real) y `academic.mock.ts` (simulado).
 */
export interface AcademicApi {
  /**
   * Lista todas las facultades.
   *
   * @throws {ApiError} Con un mensaje apto para la UI si el backend falla.
   */
  listFaculties(user: User): Promise<Faculty[]>;

  /**
   * Lista todas las carreras.
   *
   * @throws {ApiError} Con un mensaje apto para la UI si el backend falla.
   */
  listDegrees(user: User): Promise<Degree[]>;
}
