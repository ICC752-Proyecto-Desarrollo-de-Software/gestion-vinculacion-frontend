/**
 * Utilidades de rango para consultar actividades.
 *
 * El backend filtra por ventana (`timeMin`/`timeMax`), así que cada vista
 * decide el rango que necesita: el calendario pide un mes con contexto de los
 * meses vecinos; historial/trazabilidad/home pedirán rangos distintos.
 */

/**
 * Ventana de un mes visible: desde el día 1 del mes anterior hasta el final
 * del mes siguiente (misma cobertura que usaba el store del calendario, para
 * que el `MiniCalendar` tenga eventos de los meses vecinos).
 *
 * @example
 * const { events } = useActivities(monthWindow(date));
 */
export function monthWindow(date: Date): { timeMin: Date; timeMax: Date } {
  const year = date.getFullYear();
  const month = date.getMonth();
  return {
    timeMin: new Date(year, month - 1, 1),
    timeMax: new Date(year, month + 2, 0, 23, 59, 59),
  };
}
