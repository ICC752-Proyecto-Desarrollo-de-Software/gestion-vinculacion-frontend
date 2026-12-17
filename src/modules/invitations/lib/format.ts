/**
 * Formateo de fechas compartido por la vista de invitaciones
 * (tarjeta, sheet de detalle y lista de convocatorias).
 */

const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

/** `"18 Jun 2026 • 10:30 hrs"` a partir de un ISO 8601. */
export function formatFecha(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()} • ${hh}:${mm} hrs`;
}
