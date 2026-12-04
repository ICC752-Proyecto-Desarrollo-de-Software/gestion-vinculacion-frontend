/**
 * Dedup de peticiones en vuelo.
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
 * (ver `modules/activities/README.md`, sección «Dedup de `GET /activities/`»).
 *
 * TODO(abort): cancelar la petición cuando el último consumidor se desmonta
 * (hoy una sección abandonada sigue ocupando backend). Requiere refcount por
 * key y un `AbortSignal` por consumidor: una cancelación individual no debe
 * romper a los demás que comparten la misma promesa. Por eso el `signal` de
 * `ListActivitiesOptions` se ignora en el listado compartido.
 */

const inflight = new Map<string, Promise<unknown>>();

/**
 * Ejecuta `loader()` solo si no hay una petición con la misma `key` en vuelo;
 * en caso contrario devuelve la promesa compartida (éxito y error llegan a
 * todos los unidos).
 *
 * @param key Identidad de la petición (uid + ruta + params normalizados).
 * @param loader Crea la petición real (p. ej. una llamada a `request`).
 */
export function dedupe<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const shared = inflight.get(key);
  if (shared) return shared as Promise<T>;

  const promise = loader().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
