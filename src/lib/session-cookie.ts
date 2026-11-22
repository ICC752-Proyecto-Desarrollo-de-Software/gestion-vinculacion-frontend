/**
 * Gestión de la cookie de sesión para el Proxy de Next.js 16.
 *
 * Mantiene la cookie `vct_session` sincronizada con el estado de autenticación
 * de Firebase y el backend, permitiendo que `proxy.ts` realice comprobaciones
 * optimistas inmediatas antes del renderizado.
 */

const SESSION_COOKIE_NAME = "vct_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 días

export function setSessionCookie(role?: string): void {
  if (typeof document === "undefined") return;

  const value = role ? encodeURIComponent(role) : "active";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${SESSION_COOKIE_NAME}=${value}; path=/; max-age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function clearSessionCookie(): void {
  if (typeof document === "undefined") return;

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secure}`;
}

export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false;

  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim().startsWith(`${SESSION_COOKIE_NAME}=`));
}
