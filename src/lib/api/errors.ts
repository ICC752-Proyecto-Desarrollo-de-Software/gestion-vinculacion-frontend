/**
 * Errores de la capa API.
 *
 * `request` (ver `http.ts`) lanza siempre un `ApiError` cuando algo falla, de modo
 * que la UI y los módulos puedan decidir qué hacer según `status` sin parsear texto.
 */

/** `status` usado cuando no hubo respuesta HTTP (red caída, CORS, DNS, etc.). */
export const NETWORK_ERROR_STATUS = 0;

export const SESSION_EXPIRED_MESSAGE = "Tu sesión expiró. Cierra sesión y vuelve a entrar.";
export const NETWORK_ERROR_MESSAGE =
  "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

export class ApiError extends Error {
  /** Código HTTP, o `NETWORK_ERROR_STATUS` (0) si no hubo respuesta. */
  readonly status: number;
  /** Cuerpo ya parseado de la respuesta (puede ser `null`). No loguear: puede contener datos personales. */
  readonly body: unknown;

  constructor(status: number, message: string, body?: unknown, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  get isNetworkError(): boolean {
    return this.status === NETWORK_ERROR_STATUS;
  }
}

/**
 * `true` si `error` es un `ApiError` con alguno de los códigos indicados.
 *
 * @example
 * if (hasStatus(error, 401, 403)) return null;
 */
export function hasStatus(error: unknown, ...statuses: number[]): error is ApiError {
  return error instanceof ApiError && statuses.includes(error.status);
}

/** `true` si la petición fue cancelada con un `AbortSignal`. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * Extrae un mensaje legible del cuerpo de error de FastAPI.
 *
 * FastAPI devuelve `detail` como string (errores de negocio) o como lista de
 * `{ msg, loc, ... }` (errores de validación 422).
 *
 * @returns El mensaje, o `undefined` si el cuerpo no trae un `detail` utilizable.
 */
export function extractDetail(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;

  const detail = (body as { detail?: unknown }).detail;

  if (typeof detail === "string") return detail || undefined;

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) =>
        typeof item === "object" && item !== null ? (item as { msg?: unknown }).msg : undefined,
      )
      .filter((msg): msg is string => typeof msg === "string" && msg.length > 0);
    return messages.length > 0 ? messages.join("; ") : undefined;
  }

  return undefined;
}
