/**
 * Cliente HTTP hacia el backend.
 *
 * Centraliza dos responsabilidades:
 *  1. `verifySession`: validar con el backend el ID token y obtener la sesión
 *     del usuario (email, nombre, rol, estado).
 *  2. `apiFetch`: realizar peticiones autenticadas adjuntando siempre el ID token.
 *
 * Con `NEXT_PUBLIC_USE_MOCK_API=true` no se realizan peticiones reales: se simula
 * la respuesta del backend (el ID token de Firebase sí se obtiene de verdad).
 *
 * Variables de entorno:
 *  - NEXT_PUBLIC_API_URL: URL base del backend.
 *  - NEXT_PUBLIC_USE_MOCK_API: "true" para usar el modo mock.
 */

import type { User } from "firebase/auth";
import type { AuthSession } from "@/modules/auth/types/session";
import type { StudentProfile } from "@/modules/auth/types/student-profile";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

// Evita desplegar por error con respuestas simuladas.
if (USE_MOCK && process.env.NODE_ENV === "production") {
  throw new Error("El modo mock no puede usarse en producción");
}

/**
 * Pide al backend que valide el ID token y devuelve la sesión del usuario.
 *
 * No usa `apiFetch` a propósito: `apiFetch` redirige a `/login` ante un 401,
 * lo que provocaría un bucle durante el proceso de login.
 *
 * @param user - Usuario autenticado en Firebase.
 * @returns La `AuthSession` si el backend aceptó el token; `null` si lo rechazó (401/403).
 * @throws Error si falla la red o la respuesta no tiene la forma esperada.
 *
 * @example
 * const session = await verifySession(firebaseUser);
 * if (!session) await signOut(auth);
 */
export async function verifySession(user: User): Promise<AuthSession | null> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] GET /auth/verify", token.slice(0, 20) + "…");
    await new Promise((r) => setTimeout(r, 500)); // simula latencia
    // Payload igual al del backend real. Cambia el email para probar el rechazo.
    return {
      email: "ana.perez@ufromail.cl",
      name: "Ana Perez",
      role: "coordinador",
      status: null,
    };
  }

  const res = await fetch(`${BASE_URL}/auth/verify`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401 || res.status === 403) return null; // token rechazado
  if (!res.ok) throw new Error(`Error del servidor: ${res.status}`);

  const data = (await res.json()) as Partial<AuthSession>;
  console.log("[api] GET /auth/verify →", res.status, data); // TEMP: depurar respuesta del backend

  if (typeof data?.email !== "string" || typeof data?.name !== "string") {
    throw new Error("Respuesta inválida de /auth/verify");
  }

  return data as AuthSession;
}

/**
 * Envía el perfil del laborante al backend al terminar el onboarding.
 *
 * POST /auth/student/profile — adjunta el ID token de Firebase y el cuerpo
 * con todos los campos acumulados en los pasos 1 y 2.
 *
 * No usa `apiFetch` (mismo motivo que `verifySession`: evitar la redirección
 * a `/login` en medio del registro).
 *
 * @param user - Usuario autenticado en Firebase.
 * @param profile - Datos completos del perfil (paso 1 + paso 2).
 * @throws Error con mensaje apto para la UI si el backend rechaza o falla la red.
 *
 * @example
 * await createStudentProfile(user, profile);
 * router.replace("/");
 */
export async function createStudentProfile(
  user: User,
  profile: StudentProfile,
): Promise<void> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] POST /auth/student/profile", profile);
    await new Promise((r) => setTimeout(r, 500)); // simula latencia
    return;
  }

  console.log("[api] POST /auth/student/profile ← envío", profile); // TEMP: depurar

  const res = await fetch(`${BASE_URL}/auth/student/profile`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });

  // Lee la respuesta una sola vez para poder loguearla y reutilizar `detail`.
  const body = await res.json().catch(() => null);
  console.log("[api] POST /auth/student/profile →", res.status, body); // TEMP: depurar

  if (res.status === 401 || res.status === 403) {
    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a entrar.");
  }
  if (!res.ok) {
    // FastAPI devuelve el detalle de validación en `detail` (422) o `detail` string.
    const detail = body?.detail;
    const message = Array.isArray(detail)
      ? detail
          .map((d: { msg?: string }) => d.msg)
          .filter(Boolean)
          .join("; ")
      : detail;
    console.log("[api] POST /auth/student/profile ✗", message); // TEMP: depurar
    throw new Error(message || `No se pudo guardar el perfil (${res.status}).`);
  }
}
