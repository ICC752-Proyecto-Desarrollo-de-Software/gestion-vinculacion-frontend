"use client";

/**
 * Guard de autorización **por rol** para un route group del dashboard.
 *
 * A diferencia de `AuthGuard`, no monta proveedores adicionales ni consulta el
 * perfil de staff: esa responsabilidad es exclusiva del `AuthGuard` del layout
 * `(dashboard)`. Reutilizar `AuthGuard` aquí provocaría una segunda llamada a
 * `GET /student-staff/me` por cada entrada a una ruta del grupo.
 *
 * Comportamiento:
 *  - `status === "loading"` → muestra "Cargando…" (no redirige aún).
 *  - rol distinto al requerido → `router.replace("/")` y muestra "Cargando…"
 *    mientras tanto (evita parpadeo del contenido denegado).
 *  - rol correcto → renderiza `children`.
 *
 * El enrutamiento por estado de perfil del laborante (pendiente/rechazado)
 * sigue a cargo del guard externo del onboarding, único que debe redirigir
 * hacia allá.
 *
 * Importante: protege la interfaz, no los datos. El backend sigue siendo la
 * autoridad y responde `403` en los endpoints reservados a cada rol.
 *
 * @param props.children - Contenido del route group.
 * @param props.requiredRole - Rol (o lista de roles) requerido para ver el contenido.
 * @param props.fallback - Contenido mientras resuelve o redirige (por defecto
 *   `"Cargando…"`). Los layouts de grupo pasan un skeleton para que la
 *   pantalla nunca quede en blanco durante el `router.replace("/")`.
 *
 * @example
 * // app/(dashboard)/(coordinador)/layout.tsx
 * export default function Layout({ children }: { children: React.ReactNode }) {
 *   return <RoleGuard requiredRole="coordinador">{children}</RoleGuard>;
 * }
 */

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../providers/auth-provider";
import { UserRole } from "../types/session";
import AuthLoadingView from "./AuthLoadingView";

export default function RoleGuard({
  children,
  requiredRole,
  fallback,
}: {
  children: React.ReactNode;
  requiredRole: UserRole | UserRole[];
  fallback?: React.ReactNode;
}) {
  const { status, session } = useAuth();
  const router = useRouter();

  const hasRequiredRole = Array.isArray(requiredRole)
    ? !!session?.role && requiredRole.includes(session.role)
    : session?.role === requiredRole;

  useEffect(() => {
    // `replace` evita que "atrás" devuelva a una ruta denegada.
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status === "authenticated" && !hasRequiredRole) {
      router.replace("/");
    }
  }, [status, hasRequiredRole, router]);

  if (status !== "authenticated") {
    return <AuthLoadingView />;
  }

  if (!hasRequiredRole) {
    return <>{fallback ?? <AuthLoadingView />}</>;
  }

  return <>{children}</>;
}
