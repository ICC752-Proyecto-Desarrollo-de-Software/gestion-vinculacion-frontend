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
      role: "laborante",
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