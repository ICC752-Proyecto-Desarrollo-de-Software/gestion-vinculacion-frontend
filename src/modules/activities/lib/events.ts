/**
 * Evento ligero para sincronizar los listados de actividades.
 *
 * El calendario, el detalle y `/actividades` montan instancias distintas de
 * `useActivities`. Tras crear, editar o eliminar una actividad, emiten este
 * evento para que todas vuelvan a consultar `GET /activities/`.
 */

const EVENT_NAME = "vct:activities:changed";

export function notifyActivitiesChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT_NAME));
  }
}

export function subscribeActivitiesChanged(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
