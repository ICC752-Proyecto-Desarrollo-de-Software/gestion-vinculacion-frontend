/**
 * Cliente HTTP hacia el backend.
 *
 * `request` es el ÚNICO lugar del proyecto que llama a `fetch` contra el backend.
 * Se encarga de:
 *  - Obtener el ID token de Firebase y enviarlo como `Authorization: Bearer`.
 *  - Construir la URL con query params (omitiendo `null`/`undefined`).
 *  - Serializar el body como JSON, o enviarlo tal cual si es `FormData`
 *    (multipart; el browser pone el `Content-Type` con el boundary).
 *  - Parsear la respuesta (tolera 204 y cuerpos vacíos o no-JSON).
 *  - Convertir cualquier fallo en un `ApiError` con un mensaje apto para la UI.
 *
 * NUNCA redirige ni cierra sesión: eso es responsabilidad de la capa de UI.
 * Por eso no hace falta distinguir entre "fetch autenticado" y "fetch sin redirección"
 * (p. ej. `verifySession` simplemente captura el 401/403).
 */

import type { User } from "firebase/auth";

import { API_BASE_URL, API_PREFIX } from "./config";
import {
  ApiError,
  NETWORK_ERROR_MESSAGE,
  NETWORK_ERROR_STATUS,
  SESSION_EXPIRED_MESSAGE,
  extractDetail,
  isAbortError,
} from "./errors";
import { createLogger } from "./logger";

const logger = createLogger("api");

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryValue = string | number | boolean | Date | null | undefined;
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  /** Usuario de Firebase del que se obtiene el ID token. */
  user: User;
  method?: HttpMethod;
  /** Query params. Los valores `null`/`undefined` se omiten y las `Date` se envían en ISO 8601. */
  query?: Query;
  /**
   * Cuerpo de la petición; se serializa como JSON.
   * Si es un `FormData` se envía tal cual (multipart, p. ej. subida de archivos).
   */
  body?: unknown;
  signal?: AbortSignal;
  /**
   * Mensajes amigables por código HTTP. Tienen prioridad sobre el `detail` del backend.
   * @example { 403: "Acceso denegado: solo los coordinadores pueden programar actividades." }
   */
  errorMessages?: Partial<Record<number, string>>;
  /**
   * Texto base cuando no hay mensaje específico ni `detail`; se le agrega el status.
   * @example "No se pudo guardar el perfil" → "No se pudo guardar el perfil (500)."
   */
  fallbackMessage?: string;
}

export interface DownloadFile {
  /** Cuerpo binario de la respuesta. */
  blob: Blob;
  /** Nombre sugerido para guardar el archivo. */
  filename: string;
}

export interface RequestFileOptions extends RequestOptions {
  /** Nombre de archivo usado si el backend no envía `Content-Disposition`. */
  fallbackFilename?: string;
}

const DEFAULT_ERROR_MESSAGES: Partial<Record<number, string>> = {
  401: SESSION_EXPIRED_MESSAGE,
};

function buildUrl(path: string, query?: Query): string {
  if (!path.startsWith("/")) {
    throw new Error(`La ruta debe comenzar con "/": ${path}`);
  }

  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === null || value === undefined) continue;
      params.set(key, value instanceof Date ? value.toISOString() : String(value));
    }
  }

  const queryString = params.toString();
  return `${API_BASE_URL}${API_PREFIX}${path}${queryString ? `?${queryString}` : ""}`;
}

/** Lee el cuerpo una sola vez. Devuelve `null` si está vacío o no es JSON válido. */
async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null;

  const text = await res.text().catch(() => "");
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Extrae el nombre de archivo de un `Content-Disposition`.
 *
 * Soporta `filename="..."` y `filename*=UTF-8''...` (RFC 5987). Devuelve
 * `null` si no hay un nombre utilizable.
 */
function parseContentDispositionFilename(header: string | null): string | null {
  if (!header) return null;

  const encoded = /filename\*\s*=\s*([^;]+)/i.exec(header);
  if (encoded) {
    let value = encoded[1].trim();
    const parts = value.split("''");
    if (parts.length === 2) value = parts[1];
    value = value.replace(/^["']|["']$/g, "");

    try {
      return decodeURIComponent(value) || null;
    } catch {
      return value || null;
    }
  }

  const quoted = /filename\s*=\s*"([^"]+)"/i.exec(header);
  if (quoted) return quoted[1] || null;

  const plain = /filename\s*=\s*([^;]+)/i.exec(header);
  if (plain) {
    const value = plain[1].trim().replace(/^["']|["']$/g, "");
    return value || null;
  }

  return null;
}

/**
 * Realiza una petición autenticada al backend.
 *
 * @typeParam T - Forma esperada de la respuesta (por defecto `void`, p. ej. DELETE).
 * @param path - Ruta relativa al backend, debe comenzar con "/" (ej. `/activities/`).
 * @throws {ApiError} Si el backend responde con un status no exitoso o no hay conexión.
 *
 * @example
 * const dto = await request<EventDTO>("/activities/", {
 *   user,
 *   method: "POST",
 *   body: payload,
 *   errorMessages: { 403: "Solo coordinadores." },
 * });
 */
export async function request<T = void>(path: string, options: RequestOptions): Promise<T> {
  const { user, method = "GET", query, body, signal, errorMessages, fallbackMessage } = options;

  const url = buildUrl(path, query);
  const token = await user.getIdToken();
  const hasBody = body !== undefined;
  const isFormData = body instanceof FormData;
  const startedAt = performance.now();

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  // En multipart NO se fija Content-Type: el browser agrega el boundary.
  if (hasBody && !isFormData) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: hasBody ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error; // cancelación voluntaria: no es un fallo
    logger.warn(`${method} ${path} → sin respuesta del servidor`);
    throw new ApiError(NETWORK_ERROR_STATUS, NETWORK_ERROR_MESSAGE, undefined, { cause: error });
  }

  const data = await parseBody(res);
  const elapsedMs = Math.round(performance.now() - startedAt);
  logger.debug(`${method} ${path} → ${res.status} (${elapsedMs} ms)`);

  if (!res.ok) {
    const message =
      errorMessages?.[res.status] ??
      DEFAULT_ERROR_MESSAGES[res.status] ??
      extractDetail(data) ??
      `${fallbackMessage ?? "Error del servidor"} (${res.status}).`;

    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

/**
 * Realiza una petición autenticada que devuelve un archivo binario.
 *
 * Comparte con `request` la URL, el token de Firebase y el manejo de errores,
 * pero en éxito devuelve `{ blob, filename }` en lugar de intentar parsear JSON.
 * El nombre se toma de `Content-Disposition` y, si no existe, de
 * `fallbackFilename`.
 *
 * @example
 * const { blob, filename } = await requestFile("/reports/payments/export", {
 *   user,
 *   query: { month: 9, year: 2026, export_type: "sbl" },
 *   fallbackFilename: "planilla_sbl_2026_09.xlsx",
 * });
 */
export async function requestFile(
  path: string,
  options: RequestFileOptions,
): Promise<DownloadFile> {
  const {
    user,
    method = "GET",
    query,
    body,
    signal,
    errorMessages,
    fallbackMessage,
    fallbackFilename,
  } = options;

  const url = buildUrl(path, query);
  const token = await user.getIdToken();
  const hasBody = body !== undefined;
  const isFormData = body instanceof FormData;
  const startedAt = performance.now();

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (hasBody && !isFormData) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: hasBody ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    logger.warn(`${method} ${path} → sin respuesta del servidor`);
    throw new ApiError(NETWORK_ERROR_STATUS, NETWORK_ERROR_MESSAGE, undefined, {
      cause: error,
    });
  }

  const elapsedMs = Math.round(performance.now() - startedAt);
  logger.debug(`${method} ${path} → ${res.status} (${elapsedMs} ms)`);

  if (!res.ok) {
    const data = await parseBody(res);
    const message =
      errorMessages?.[res.status] ??
      DEFAULT_ERROR_MESSAGES[res.status] ??
      extractDetail(data) ??
      `${fallbackMessage ?? "Error del servidor"} (${res.status}).`;

    throw new ApiError(res.status, message, data);
  }

  const blob = await res.blob();
  const filename =
    parseContentDispositionFilename(res.headers.get("Content-Disposition")) ??
    fallbackFilename ??
    "descarga";

  return { blob, filename };
}
