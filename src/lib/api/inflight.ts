/**
 * Dedup de peticiones en vuelo, con cancelación por consumidor.
 *
 * `dedupe` comparte una única promesa entre consumidores que pidan lo mismo
 * al mismo tiempo: si la `key` ya está en vuelo, el llamador se une a esa
 * promesa en vez de disparar otra petición. La `key` se borra en cuanto la
 * promesa se asienta (éxito o error), de modo que:
 *
 *  - **no es caché**: la siguiente consulta siempre vuelve a pedir;
 *  - solo colapsa **concurrentes**: dos llamadas secuenciales hacen dos
 *    peticiones, como corresponde.
 *
 * Motivo: cada `GET /activities/` dispara la sincronización con Google
 * Calendar en el backend; varias peticiones idénticas a la vez lo saturan
 * (ver `modules/activities/README.md`, sección «Dedup y abort de `GET /activities/`»).
 *
 * ## Cancelación (`AbortSignal` por consumidor)
 *
 * Cada consumidor puede traer su propio `signal` (p. ej. el del `AbortController`
 * de un hook al desmontar). La petición real solo se cancela cuando **todos**
 * los consumidores la abandonan (refcount en 0): una cancelación individual
 * nunca rompe a los demás que comparten la misma promesa. Por eso:
 *
 *  - un consumidor sin `signal` mantiene viva la petición (no puede cancelar);
 *  - al llegar un consumidor ya cancelado se rechaza de inmediato, sin unirse
 *    ni disparar nada;
 *  - al cancelarse el último consumidor se aborta el `fetch` y se retira la
 *    `key` de inmediato, para que nadie más se una a la petición ya muerta.
 */

interface InflightEntry {
  /** Promesa compartida que reciben todos los consumidores unidos. */
  promise: Promise<unknown>;
  /** Cancela la petición real solo cuando la abandonan todos los consumidores. */
  controller: AbortController;
  /** Consumidores que siguen interesados en la petición. */
  refs: number;
  /** Quita los listeners de `abort` cuando la petición se asienta. */
  cleanups: Set<() => void>;
}

const inflight = new Map<string, InflightEntry>();

/** `AbortError` estándar (lo reconoce `isAbortError`). */
function abortError(): DOMException {
  return new DOMException("La petición fue cancelada.", "AbortError");
}

/**
 * Ejecuta `loader()` solo si no hay una petición con la misma `key` en vuelo;
 * en caso contrario devuelve la promesa compartida (éxito y error llegan a
 * todos los unidos).
 *
 * La promesa real se crea con un `AbortSignal` propio (`loader` lo recibe y lo
 * pasa a `request`): se aborta solo cuando se suelta el último consumidor.
 *
 * @param key Identidad de la petición (uid + ruta + params normalizados).
 * @param loader Crea la petición real; recibe el `signal` con que cancelarla.
 * @param signal Cancelación de este consumidor (opcional). Si llega ya
 *   abortado, se rechaza sin tocar la petición compartida.
 * @throws {DOMException} `AbortError` si este consumidor canceló (o su
 *   promesa compartida fue cancelada por el último consumidor).
 */
export function dedupe<T>(
  key: string,
  loader: (signal: AbortSignal) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  // Un consumidor ya cancelado no debe unirse ni disparar nada.
  if (signal?.aborted) return Promise.reject(abortError());

  let entry = inflight.get(key);

  // No unirse a una petición ya cancelada (refcount en 0): se retira para que
  // el siguiente consumidor abra una nueva en vez de recibir la abortada.
  if (entry?.controller.signal.aborted) {
    inflight.delete(key);
    entry = undefined;
  }

  if (!entry) {
    const controller = new AbortController();
    const cleanups = new Set<() => void>();

    const promise = loader(controller.signal).finally(() => {
      // Solo borra la entrada si sigue siendo la vigente (pudo ser reemplazada
      // tras una cancelación): así nunca se borra la de otro consumidor.
      if (inflight.get(key)?.controller === controller) inflight.delete(key);
      for (const cleanup of cleanups) cleanup();
      cleanups.clear();
    });

    entry = { promise, controller, refs: 0, cleanups };
    inflight.set(key, entry);
  }

  const joined = entry;
  joined.refs += 1;

  if (signal) {
    const onAbort = () => {
      joined.refs -= 1;
      if (joined.refs <= 0 && !joined.controller.signal.aborted) {
        // Último consumidor: se cancela la petición real y se retira la key
        // para que nadie más se una a la ya cancelada.
        joined.controller.abort();
        if (inflight.get(key)?.controller === joined.controller) {
          inflight.delete(key);
        }
      }
    };
    signal.addEventListener("abort", onAbort, { once: true });
    joined.cleanups.add(() => signal.removeEventListener("abort", onAbort));
  }

  return joined.promise as Promise<T>;
}
