/**
 * Helpers de navegación hacia el detalle de una actividad.
 *
 * Centraliza la URL en un solo lugar: la página de detalle vive en
 * `/actividades/detalle` con el id como **query param** (el proyecto buildea
 * con `output: "export"`; ver `next.config.ts`), y todos los enlaces
 * (dashboards, calendario) deben construirla igual.
 */

/**
 * Ruta de detalle de una actividad.
 *
 * @example
 * router.push(activityDetailPath(activity.id)); // "/actividades/detalle?id=42"
 */
export function activityDetailPath(id: string | number): string {
  return `/actividades/detalle?id=${encodeURIComponent(String(id))}`;
}
