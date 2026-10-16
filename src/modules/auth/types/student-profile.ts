/**
 * Tipos del perfil de estudiante/laborante.
 */

/**
 * Cuerpo de `POST /auth/student/profile` (y respuesta de `GET`).
 * Espejo de `StudentProfileCreate` del backend.
 *
 * @property full_name - Nombre completo (paso 1).
 * @property rut - RUT chileno (paso 1).
 * @property birth_date - Fecha de nacimiento `YYYY-MM-DD` (paso 1).
 * @property phone - Teléfono de contacto (paso 1).
 * @property enrollment_number - Número de matrícula (paso 2).
 * @property faculty - Facultad UFRO (paso 2).
 * @property career - Carrera (paso 2).
 */
export interface StudentProfile {
  full_name: string;
  rut: string;
  birth_date: string;
  phone: string;
  enrollment_number: string;
  faculty: string;
  career: string;
}

/**
 * Borrador del onboarding: campos acumulados entre pasos.
 *
 * Extiende el perfil con los pedazos de la fecha de nacimiento para poder
 * persistir un día/mes/año incompleto sin perder lo tipeado al navegar
 * entre pasos. `birth_date` se arma recién al enviar.
 */
export type StudentProfileDraft = Partial<StudentProfile> & {
  birth_day?: string;
  birth_month?: string;
  birth_year?: string;
};
