/**
 * Configuración del cliente HTTP.
 *
 * Única fuente de verdad de las variables de entorno de la capa API.
 * Valida al cargar (fail-fast): es preferible que el build falle a desplegar
 * apuntando a `127.0.0.1` o con respuestas simuladas.
 *
 * Variables de entorno (Next.js las reemplaza en build, por eso se leen siempre
 * con acceso literal `process.env.NEXT_PUBLIC_*`):
 *  - NEXT_PUBLIC_API_URL: URL base del backend (obligatoria en producción).
 *  - NEXT_PUBLIC_USE_MOCK_API: "true" para usar el modo mock (solo desarrollo).
 */

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL;

/** `true` si la app debe usar las implementaciones mock en lugar del backend real. */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

// Evita desplegar por error con respuestas simuladas.
if (USE_MOCK && IS_PRODUCTION) {
  throw new Error("El modo mock no puede usarse en producción");
}

// Evita que producción apunte en silencio a localhost.
if (IS_PRODUCTION && !RAW_API_URL) {
  throw new Error("Falta la variable de entorno NEXT_PUBLIC_API_URL");
}

/** URL base del backend, sin barra final. */
export const API_BASE_URL = (RAW_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

/** Prefijo común de todas las rutas del backend. */
export const API_PREFIX = "/api";

/** Zona horaria con la que se crean los eventos. */
export const DEFAULT_TIME_ZONE = "America/Santiago";
