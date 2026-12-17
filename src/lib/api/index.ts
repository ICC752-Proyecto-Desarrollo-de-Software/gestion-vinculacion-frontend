/**
 * API pública de la capa transversal `lib/api`.
 *
 * Los módulos (`modules/*​/api`) importan desde aquí:
 *   import { request, ApiError, hasStatus } from "@/lib/api";
 *
 * Los helpers de mock (`@/lib/api/mock`) se importan directamente y no se
 * re-exportan, para que el código de producción no dependa de ellos.
 */

export { USE_MOCK } from "./config";
export {
  ApiError,
  NETWORK_ERROR_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  extractDetail,
  hasStatus,
  isAbortError,
} from "./errors";
export { request, requestFile } from "./http";
export { dedupe } from "./inflight";
export type {
  DownloadFile,
  HttpMethod,
  Query,
  QueryValue,
  RequestFileOptions,
  RequestOptions,
} from "./http";
export { createLogger } from "./logger";
export type { Logger } from "./logger";
