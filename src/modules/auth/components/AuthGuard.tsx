"use client";

/**
 * Guard de rutas protegidas (equivalente a un `CanActivate` de Angular).
 *
 * Solo renderiza a sus hijos cuando la sesión está `"authenticated"`
 * (Firebase + backend). Si no hay sesión válida, redirige a `/login`.
 *
 * Importante: protege la interfaz, no los datos. La seguridad real la
 * garantiza el backend validando el ID token en cada petición.
 */

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../providers/auth-provider";
import { UserRole } from "../types/session";


/**
 * Envuelve contenido que requiere sesión (y opcionalmente un rol).
 *
 * Comportamiento según `status` y `requiredRole`:
 *  - `loading`: muestra "Cargando…" (no redirige aún).
 *  - `unauthenticated`: redirige a `/login` y muestra "Cargando…" mientras tanto.
 *  - `authenticated` + rol distinto al requerido: redirige a `/` (dashboard).
 *  - `authenticated` + rol correcto (o sin `requiredRole`): renderiza `children`.
 *
 * @param props.children - Contenido protegido.
 * @param props.requiredRole - Rol mínimo/exacto requerido para ver el contenido.
 *
 * @example
 * // app/(dashboard)/layout.tsx
 * export default function Layout({ children }: { children: React.ReactNode }) {
 *   return <AuthGuard>{children}</AuthGuard>;
 * }
 *
 * @example
 * // app/(auth)/(onboarding)/layout.tsx — solo laborantes
 * <AuthGuard requiredRole="laborante">{children}</AuthGuard>
 */
export default function AuthGuard({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
}) {
  const { status, session } = useAuth();
  const router = useRouter();

  // `false` mientras carga o si el rol no coincide (evita parpadeo del contenido).
  const hasRequiredRole =
    !requiredRole ||
    (Array.isArray(requiredRole)
      ? !!session?.role && requiredRole.includes(session.role)
      : session?.role === requiredRole);

  useEffect(() => {
    // `replace` evita que "atrás" devuelva a una ruta protegida sin sesión.
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    // Sesión válida pero rol insuficiente → fuera del onboarding.
    if (status === "authenticated" && !hasRequiredRole) {
      router.replace("/");
    }

    if (
      status === "authenticated" &&
      session?.role === "laborante" &&
      session?.status === "pendiente"
    ) {
      router.replace("/status");
      return;
    }

    if (
      status === "authenticated" &&
      session?.role === "laborante" &&
      session?.status === "rechazado"
    ) {
      router.replace("/status");
      return;
    }

    if (
      status === "authenticated" &&
      session?.role === "laborante" &&
      session?.status === "sin_perfil"
    ) {
      router.replace("/paso-1");
      return;
    }

    if (
      status === "authenticated" &&
      session?.role === "laborante" &&
      session?.status === "aprobado"
    ) {
      router.replace("/");
    }
  }, [status, hasRequiredRole, session, router]);

  if (status !== "authenticated" || !hasRequiredRole) return <p>Cargando…</p>;
  return <>{children}</>;
}
