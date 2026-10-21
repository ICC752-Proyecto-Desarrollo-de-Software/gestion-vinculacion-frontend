/**
 * Utilidades compartidas por las implementaciones mock de cada módulo.
 *
 * No se re-exporta desde `@/lib/api` a propósito: solo los archivos `*.mock.ts`
 * deberían importarlo, así el código de producción nunca lo toca.
 */

/** Simula la latencia de red de una petición real. */
export function simulateLatency(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
