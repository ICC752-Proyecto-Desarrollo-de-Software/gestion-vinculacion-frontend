/**
 * Derivación del periodo académico vigente (año + semestre) para la
 * subida del horario en el onboarding.
 *
 * El backend exige `year` y `semester` como campos `Form(...)` del upload;
 * en vez de pedírselos al usuario se derivan de la fecha actual:
 *
 *  - meses 3–7  → semestre 1 del año en curso (planilla mar–jul).
 *  - meses 8–12 → semestre 2 del año en curso (planilla ago–dic).
 *  - meses 1–2  → semestre 1 del año en curso: a inicios de año ya rige
 *                 la planilla del semestre entrante.
 *
 * El calendario UFRO puede variar entre años; si la fecha de corte cambia,
 * solo hay que ajustar los límites de este archivo.
 */

/** Periodo académico al que pertenece una fecha. */
export interface AcademicPeriod {
  /** Año académico (ej: 2026). */
  year: number;
  /** Semestre académico (1 o 2). */
  semester: 1 | 2;
}

/**
 * Calcula el periodo académico vigente para una fecha.
 *
 * @param date Fecha de referencia; por defecto la fecha actual.
 * @example
 * getCurrentAcademicPeriod(new Date("2026-05-10")); // { year: 2026, semester: 1 }
 * getCurrentAcademicPeriod(new Date("2026-11-03")); // { year: 2026, semester: 2 }
 */
export function getCurrentAcademicPeriod(date: Date = new Date()): AcademicPeriod {
  const month = date.getMonth() + 1; // 1–12
  // Ene–Jul → semestre 1 (en ene–feb aún rige la planilla del semestre
  // entrante); Ago–Dic → semestre 2.
  const semester: 1 | 2 = month <= 7 ? 1 : 2;
  return { year: date.getFullYear(), semester };
}
