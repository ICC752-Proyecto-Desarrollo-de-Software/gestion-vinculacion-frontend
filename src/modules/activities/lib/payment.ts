/**
 * Formateo de montos en pesos chilenos (CLP).
 *
 * Formato estable, sin depender del locale del navegador/servidor:
 * `$20000` → `$20.000`.
 */

/** Monto CLP sin decimales, con separador de miles por punto. */
export function formatPayment(value: number): string {
  return `$${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
