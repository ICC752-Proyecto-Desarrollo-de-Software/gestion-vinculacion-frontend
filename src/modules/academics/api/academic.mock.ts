/**
 * Implementación simulada de la API del catálogo académico.
 *
 * No realiza peticiones reales: los datos son una copia de las respuestas
 * reales de `GET /academic/faculties` y `GET /academic/degrees` (6
 * facultades y 45 carreras), para poder recorrer el paso 2 con
 * `NEXT_PUBLIC_USE_MOCK_API=true`.
 *
 * `MOCK_DEGREES` además lo reutiliza `auth.mock.ts` para armar la respuesta
 * de `createStaffProfile`.
 */

import { simulateLatency } from "@/lib/api/mock";
import { createLogger } from "@/lib/api/logger";

import type { AcademicApi, Degree, Faculty } from "./academic.types";

const logger = createLogger("mock api");

/** Facultades (idénticas a las del backend). */
export const MOCK_FACULTIES: Faculty[] = [
  { id_faculty: 1, faculty_name: "Facultad de Ciencias Agropecuarias y Medioambiente", faculty_alias: "FCAM" },
  { id_faculty: 2, faculty_name: "Facultad de Ciencias Jurídicas y Empresariales", faculty_alias: "FCJE" },
  { id_faculty: 3, faculty_name: "Facultad de Educación, Ciencias Sociales y Humanidades", faculty_alias: "FECH" },
  { id_faculty: 4, faculty_name: "Facultad de Ingeniería y Ciencias", faculty_alias: "FICA" },
  { id_faculty: 5, faculty_name: "Facultad de Medicina", faculty_alias: "FACMED" },
  { id_faculty: 6, faculty_name: "Facultad de Odontología", faculty_alias: "FODO" },
];

/** Carreras: `[id_degree, degree_name, id_faculty]` (mismas filas que la DB). */
const MOCK_DEGREE_ROWS: readonly (readonly [number, string, number])[] = [
  [1, "Agronomía", 1],
  [2, "Biotecnología", 1],
  [3, "Ingeniería en Recursos Naturales", 1],
  [4, "Medicina Veterinaria", 1],
  [5, "Contador Público y Auditor", 2],
  [6, "Derecho", 2],
  [7, "Ingeniería Comercial", 2],
  [8, "Bachillerato en Ciencias Sociales", 3],
  [9, "Pedagogía en Castellano y Comunicación", 3],
  [10, "Pedagogía en Ciencias mención Biología, Química o Física", 3],
  [11, "Pedagogía en Educación Diferencial", 3],
  [12, "Pedagogía en Educación Física, Deportes y Recreación", 3],
  [13, "Pedagogía en Historia, Geografía y Educación Cívica", 3],
  [14, "Pedagogía en Inglés", 3],
  [15, "Pedagogía en Matemática", 3],
  [16, "Periodismo", 3],
  [17, "Psicología", 3],
  [18, "Sociología", 3],
  [19, "Trabajo Social", 3],
  [20, "Bioquímica", 4],
  [21, "Ingeniería Civil", 4],
  [22, "Ingeniería Civil Ambiental", 4],
  [23, "Ingeniería Civil en Biotecnología", 4],
  [24, "Ingeniería Civil Eléctrica", 4],
  [25, "Ingeniería Civil Electrónica", 4],
  [26, "Ingeniería Civil Física", 4],
  [27, "Ingeniería Civil Industrial", 4],
  [28, "Ingeniería Civil Informática", 4],
  [29, "Ingeniería Civil Matemática", 4],
  [30, "Ingeniería Civil Mecánica", 4],
  [31, "Ingeniería Civil Química", 4],
  [32, "Ingeniería Civil Telemática", 4],
  [33, "Ingeniería en Construcción", 4],
  [34, "Ingeniería Informática", 4],
  [35, "Plan Común Ingeniería Civil", 4],
  [36, "Enfermería", 5],
  [37, "Fonoaudiología", 5],
  [38, "Kinesiología", 5],
  [39, "Medicina", 5],
  [40, "Nutrición y Dietética", 5],
  [41, "Obstetricia y Puericultura", 5],
  [42, "Química y Farmacia", 5],
  [43, "Tecnología Médica", 5],
  [44, "Terapia Ocupacional", 5],
  [45, "Odontología", 6],
];

/** Carreras con la forma completa de `DegreeResponse` (facultad denormalizada). */
export const MOCK_DEGREES: Degree[] = MOCK_DEGREE_ROWS.map(
  ([id_degree, degree_name, id_faculty]) => {
    const faculty = MOCK_FACULTIES.find((f) => f.id_faculty === id_faculty)!;
    return {
      id_degree,
      degree_name,
      id_faculty,
      faculty_name: faculty.faculty_name,
      faculty_alias: faculty.faculty_alias,
    };
  },
);

/** Es fábrica: no ejecuta nada al importarse. */
export function createAcademicMockApi(): AcademicApi {
  return {
    async listFaculties() {
      logger.debug("GET /academic/faculties");
      await simulateLatency(300);
      return MOCK_FACULTIES;
    },

    async listDegrees() {
      logger.debug("GET /academic/degrees");
      await simulateLatency(300);
      return MOCK_DEGREES;
    },
  };
}
