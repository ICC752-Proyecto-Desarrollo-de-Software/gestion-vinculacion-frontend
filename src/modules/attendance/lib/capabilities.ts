/**
 * Feature flags de la funcionalidad de asistencia.
 *
 * El MVP funciona con el contrato actual del backend:
 *  - sin observaciones persistidas (BE-01),
 *  - sin horas editables (BE-02),
 *  - sin métricas de resumen en el panel (BE-03).
 *
 * Cuando el backend habilite cada mejora, basta con cambiar el flag a `true`
 * (y actualizar DTO/mapper si cambia el contrato). La UI ya respeta estos flags.
 */

/** BE-01: observaciones por laborante persistidas por el backend. */
export const ATTENDANCE_OBSERVATIONS_ENABLED = false;

/** BE-02: horas trabajadas editables por el coordinador. */
export const ATTENDANCE_EDITABLE_HOURS_ENABLED = false;

/** BE-03: resumen de asistencia disponible para el panel sin N+1. */
export const ATTENDANCE_SUMMARY_ENABLED = false;
