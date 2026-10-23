/**
 * Catálogo de carreras y facultades — MOCK TEMPORAL.
 *
 * El backend aún no expone un endpoint para listar los degrees, así que el
 * onboarding usa este catálogo hardcodeado con los datos reales de la tabla
 * `degrees`. Los nombres `MOCK_*` marcan lo que debe eliminarse cuando el
 * backend publique algo como `GET /degrees`: reemplazar los datos por esa
 * llamada y borrar este archivo.
 *
 * Los tipos (`FacultyAlias`, `Degree`) sí son contrato estable: espejan las
 * columnas de `degrees` y `faculty_alias` en el backend.
 */

/** Alias de facultad usado por la tabla `degrees`. */
export type FacultyAlias = "FCAM" | "FCJE" | "FECH" | "FICA" | "FACMED" | "FODO";

/** Fila del catálogo de carreras (`degrees`). */
export interface Degree {
  /** Identificador de la carrera (PK de `degrees`). */
  id_degree: number;
  /** Nombre formal de la carrera (único). */
  degree_name: string;
  /** Facultad a la que pertenece la carrera. */
  faculty_alias: FacultyAlias;
}

/** Orden de las facultades en el selector del paso 2. */
export const MOCK_FACULTIES: readonly FacultyAlias[] = [
  "FCAM",
  "FCJE",
  "FECH",
  "FICA",
  "FACMED",
  "FODO",
];

/** Nombre completo de cada facultad, para mostrar en la UI. */
export const MOCK_FACULTY_NAMES: Record<FacultyAlias, string> = {
  FCAM: "Facultad de Ciencias Agropecuarias y Médico Veterinaria",
  FCJE: "Facultad de Ciencias Jurídicas y Económicas",
  FECH: "Facultad de Educación, Ciencias Sociales y Humanidades",
  FICA: "Facultad de Ingeniería y Ciencias",
  FACMED: "Facultad de Medicina",
  FODO: "Facultad de Odontología",
};

/**
 * Carreras UFRO con su `id_degree` (catálogo hardcodeado, temporal).
 *
 * Espeja el contenido actual de la tabla `degrees`; el orden agrupa por
 * facultad tal como la entrega la base de datos.
 */
export const MOCK_DEGREES: readonly Degree[] = [
  { id_degree: 1, degree_name: "Agronomía", faculty_alias: "FCAM" },
  { id_degree: 2, degree_name: "Biotecnología", faculty_alias: "FCAM" },
  { id_degree: 3, degree_name: "Ingeniería en Recursos Naturales", faculty_alias: "FCAM" },
  { id_degree: 4, degree_name: "Medicina Veterinaria", faculty_alias: "FCAM" },
  { id_degree: 5, degree_name: "Contador Público y Auditor", faculty_alias: "FCJE" },
  { id_degree: 6, degree_name: "Derecho", faculty_alias: "FCJE" },
  { id_degree: 7, degree_name: "Ingeniería Comercial", faculty_alias: "FCJE" },
  { id_degree: 8, degree_name: "Bachillerato en Ciencias Sociales", faculty_alias: "FECH" },
  { id_degree: 9, degree_name: "Pedagogía en Castellano y Comunicación", faculty_alias: "FECH" },
  {
    id_degree: 10,
    degree_name: "Pedagogía en Ciencias mención Biología, Química o Física",
    faculty_alias: "FECH",
  },
  { id_degree: 11, degree_name: "Pedagogía en Educación Diferencial", faculty_alias: "FECH" },
  {
    id_degree: 12,
    degree_name: "Pedagogía en Educación Física, Deportes y Recreación",
    faculty_alias: "FECH",
  },
  {
    id_degree: 13,
    degree_name: "Pedagogía en Historia, Geografía y Educación Cívica",
    faculty_alias: "FECH",
  },
  { id_degree: 14, degree_name: "Pedagogía en Inglés", faculty_alias: "FECH" },
  { id_degree: 15, degree_name: "Pedagogía en Matemática", faculty_alias: "FECH" },
  { id_degree: 16, degree_name: "Periodismo", faculty_alias: "FECH" },
  { id_degree: 17, degree_name: "Psicología", faculty_alias: "FECH" },
  { id_degree: 18, degree_name: "Sociología", faculty_alias: "FECH" },
  { id_degree: 19, degree_name: "Trabajo Social", faculty_alias: "FECH" },
  { id_degree: 20, degree_name: "Bioquímica", faculty_alias: "FICA" },
  { id_degree: 21, degree_name: "Ingeniería Civil", faculty_alias: "FICA" },
  { id_degree: 22, degree_name: "Ingeniería Civil Ambiental", faculty_alias: "FICA" },
  { id_degree: 23, degree_name: "Ingeniería Civil en Biotecnología", faculty_alias: "FICA" },
  { id_degree: 24, degree_name: "Ingeniería Civil Eléctrica", faculty_alias: "FICA" },
  { id_degree: 25, degree_name: "Ingeniería Civil Electrónica", faculty_alias: "FICA" },
  { id_degree: 26, degree_name: "Ingeniería Civil Física", faculty_alias: "FICA" },
  { id_degree: 27, degree_name: "Ingeniería Civil Industrial", faculty_alias: "FICA" },
  { id_degree: 28, degree_name: "Ingeniería Civil Informática", faculty_alias: "FICA" },
  { id_degree: 29, degree_name: "Ingeniería Civil Matemática", faculty_alias: "FICA" },
  { id_degree: 30, degree_name: "Ingeniería Civil Mecánica", faculty_alias: "FICA" },
  { id_degree: 31, degree_name: "Ingeniería Civil Química", faculty_alias: "FICA" },
  { id_degree: 32, degree_name: "Ingeniería Civil Telemática", faculty_alias: "FICA" },
  { id_degree: 33, degree_name: "Ingeniería en Construcción", faculty_alias: "FICA" },
  { id_degree: 34, degree_name: "Ingeniería Informática", faculty_alias: "FICA" },
  { id_degree: 35, degree_name: "Plan Común Ingeniería Civil", faculty_alias: "FICA" },
  { id_degree: 36, degree_name: "Enfermería", faculty_alias: "FACMED" },
  { id_degree: 37, degree_name: "Fonoaudiología", faculty_alias: "FACMED" },
  { id_degree: 38, degree_name: "Kinesiología", faculty_alias: "FACMED" },
  { id_degree: 39, degree_name: "Medicina", faculty_alias: "FACMED" },
  { id_degree: 40, degree_name: "Nutrición y Dietética", faculty_alias: "FACMED" },
  { id_degree: 41, degree_name: "Obstetricia y Puericultura", faculty_alias: "FACMED" },
  { id_degree: 42, degree_name: "Química y Farmacia", faculty_alias: "FACMED" },
  { id_degree: 43, degree_name: "Tecnología Médica", faculty_alias: "FACMED" },
  { id_degree: 44, degree_name: "Terapia Ocupacional", faculty_alias: "FACMED" },
  { id_degree: 45, degree_name: "Odontología", faculty_alias: "FODO" },
];
