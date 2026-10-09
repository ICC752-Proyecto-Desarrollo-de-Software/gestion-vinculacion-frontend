/**
 * Cliente HTTP hacia el backend.
 *
 * Centraliza dos responsabilidades:
 *  1. `verifySession`: validar con el backend el ID token tras el login.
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

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

// Evita desplegar por error con respuestas simuladas.
if (USE_MOCK && process.env.NODE_ENV === "production") {
  throw new Error("El modo mock no puede usarse en producción");
}

/**
 * Pide al backend que valide el ID token del usuario recién autenticado.
 *
 * No usa `apiFetch` a propósito: `apiFetch` redirige a `/login` ante un 401,
 * lo que provocaría un bucle durante el proceso de login.
 *
 * @param user - Usuario autenticado en Firebase.
 * @returns `true` si el backend aceptó el token, `false` si lo rechazó.
 * @throws Error si falla la red o no se puede obtener el token.
 *
 * @example
 * const ok = await verifySession(firebaseUser);
 * if (!ok) await signOut(auth);
 */
export async function verifySession(user: User): Promise<boolean> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] POST /auth/verify", token.slice(0, 20) + "…");
    await new Promise((r) => setTimeout(r, 500)); // simula latencia
    return true; // cambia a false para probar el rechazo
  }

  const res = await fetch(`${BASE_URL}/auth/verify`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok;
}