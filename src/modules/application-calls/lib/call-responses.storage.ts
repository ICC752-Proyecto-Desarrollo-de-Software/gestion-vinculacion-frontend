/**
 * Persistencia local de mi respuesta a convocatorias (modo laborante).
 *
 * `GET /application-call/available` ya entrega la respuesta del laborante
 * inline (`my_status` → `myApplicationStatus`). Este almacenamiento queda como
 * respaldo local (modo mock/offline) y se fusiona con lo que traiga el backend:
 * si el campo viene presente manda el backend (incluso en `null`); el storage
 * solo se consulta cuando el campo no viene.
 *
 * REGLA IMPORTANTE: jamás re-enviar el `POST .../applications` automáticamente
 * solo para "verificar" el estado. El backend usa `responded_at` para el orden
 * de llegada y re-postular borra la posición en la lista de espera.
 */

import type { ApplyStatus, MyApplicationStatus } from "../api/application-calls.types";

/** Clave de `localStorage` (solo desarrollo/mock; el backend es la fuente real). */
const STORAGE_KEY = "vct.application-calls.responses";

type StoredResponses = Record<string, ApplyStatus>;

function readAll(): StoredResponses {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as StoredResponses) : {};
  } catch {
    // localStorage bloqueado/lleno/corrupto: el flujo sigue solo en memoria.
    return {};
  }
}

function writeAll(responses: StoredResponses): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
  } catch {
    // Ver arriba: preferimos perder la persistencia a romper la UI.
  }
}

/** `idCall → estado` guardado para el usuario actual (en este navegador). */
export const callResponsesStorage = {
  /** Estado persistido para esa convocatoria, o `null` si nunca respondí. */
  get(idCall: number): ApplyStatus | null {
    return readAll()[String(idCall)] ?? null;
  },

  /** Guarda (o sobrescribe) mi respuesta a una convocatoria. */
  set(idCall: number, status: ApplyStatus): void {
    const all = readAll();
    all[String(idCall)] = status;
    writeAll(all);
  },

  /** Borra mi respuesta guardada (p. ej. al cerrar sesión). */
  remove(idCall: number): void {
    const all = readAll();
    delete all[String(idCall)];
    writeAll(all);
  },
};

/**
 * Estado final de mi postulación: manda el valor del backend cuando el campo
 * viene presente (`my_status` de `GET /available` → `myApplicationStatus`),
 * aunque sea `null` (= «sin postular»). El `localStorage` solo se usa cuando
 * la capa de datos **no** trae el campo (algún endpoint/offline que no lo
 * populate), nunca para pisar un `null` explícito.
 */
export function resolveMyStatus(
  call: Pick<ApplicationCallLike, "idCall" | "myApplicationStatus">,
): MyApplicationStatus {
  return call.myApplicationStatus !== undefined
    ? call.myApplicationStatus
    : callResponsesStorage.get(call.idCall);
}

/** Structural mínimo para no importar el tipo completo en este helper. */
interface ApplicationCallLike {
  idCall: number;
  myApplicationStatus?: MyApplicationStatus;
}
