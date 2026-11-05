/**
 * Configuración del cliente HTTP.
 *
 * Única fuente de verdad de las variables de entorno de la capa API.
 * Falla al cargar (fail-fast) si se intenta producir con mocks.
 *
 * Variables de entorno (Next.js las reemplaza en build, por eso se leen siempre
 * con acceso literal `process.env.NEXT_PUBLIC_*`):
 *  - NEXT_PUBLIC_API_URL: URL base del backend. En producción, si no existe o
 *    es vacía ("") se usa el mismo origen (despliegue Docker: el nginx del
 *    contenedor hace proxy de `/api` al backend). En desarrollo, si falta se
 *    usa http://127.0.0.1:8000.
 *  - NEXT_PUBLIC_USE_MOCK_API: "true" para usar el modo mock (solo desarrollo).
 *  - NEXT_PUBLIC_MOCK_USER_ROLE: "coordinador" | "laborante" para simular la
 *    sesión autenticada en mock.
 *  - NEXT_PUBLIC_MOCK_USER_EMAIL: email del usuario mock para probar perfiles y
 *    permisos sin tocar el código de mock.
 */

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL;
const MOCK_USER_ROLE = process.env.NEXT_PUBLIC_MOCK_USER_ROLE;
const MOCK_USER_EMAIL = process.env.NEXT_PUBLIC_MOCK_USER_EMAIL;

/** `true` si la app debe usar las implementaciones mock en lugar del backend real. */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

export type MockUserRole = "coordinador" | "laborante";

export const MOCK_SESSION_ROLE: MockUserRole =
  MOCK_USER_ROLE === "laborante" ? "laborante" : "coordinador";

export const MOCK_SESSION_EMAIL = MOCK_USER_EMAIL ?? "ana.perez@ufromail.cl";

// Evita desplegar por error con respuestas simuladas.
if (USE_MOCK && IS_PRODUCTION) {
  throw new Error("El modo mock no puede usarse en producción");
}

/**
 * URL base del backend, sin barra final.
 * - Producción: `""` → peticiones relativas al mismo origen (`/api/...`),
 *   el proxy del nginx del contenedor resuelve hacia el backend.
 * - Desarrollo: `NEXT_PUBLIC_API_URL` del `.env.local`, o `127.0.0.1:8000`.
 */
export const API_BASE_URL = (
  RAW_API_URL ?? (IS_PRODUCTION ? "" : "http://127.0.0.1:8000")
).replace(/\/+$/, "");

/** Prefijo común de todas las rutas del backend. */
export const API_PREFIX = "/api";
