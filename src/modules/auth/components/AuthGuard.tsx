"use client";

/**
 * Guard de rutas protegidas (equivalente a un `CanActivate` de Angular).
 *
 * Solo renderiza sus hijos cuando la sesión está `"authenticated"`
 * (Firebase + backend). Si no hay sesión válida, redirige a `/login`.
 *
 * Además enruta al laborante según el estado de su perfil
 * (`GET /student-staff/me`, vía `StaffStatusProvider`):
 *  - `sin_perfil`  → `/paso-1` (formulario de registro).
 *  - `pendiente`   → `/status` (vista "en revisión").
 *  - `rechazado`   → `/status` (vista "rechazado").
 *  - `aprobado`    → `/` (dashboard; puede navegar cualquier ruta del mismo).
 *
 * La redirección no atrapa al aprobado en el dashboard: su destino es `/`
 * y cualquier ruta del dashboard cuenta como "su ruta" (los pasos
 * `/paso-1|2|3` cuentan como una misma ruta), así no se entra en bucles; y
 * si la consulta falla (`state === "error"`) no se
 * bloquea nada: un problema de verificación no debe impedir el acceso
 * (el 409 de duplicado sigue protegiendo contra registros repetidos).
 *
 * Para un laborante espera la respuesta antes de renderizar, para no
 * mostrar un instante el contenido que le corresponde a otro estado.
 *
 * Importante: protege la interfaz, no los datos. La seguridad real la
 * garantiza el backend validando el ID token en cada petición.
 */

import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../providers/auth-provider";
import {
  StaffStatusProvider,
  useStaffStatus,
} from "../providers/staff-status-provider";
import { routeForStaffStatus, shouldRedirect } from "../staff-routes";
import { UserRole } from "../types/session";

/**
 * Envuelve contenido que requiere sesión (y opcionalmente un rol).
 *
 * Comportamiento según `status` y `requiredRole`:
 *  - `loading`: muestra "Cargando…" (no redirige aún).
 *  - `unauthenticated`: redirige a `/login` y muestra "Cargando…" mientras tanto.
 *  - `authenticated` + rol distinto al requerido: redirige a `/` (dashboard).
 *  - `authenticated` + rol laborante: espera `GET /student-staff/me` y lo
 *    manda a la ruta que le corresponde según su estado de perfil.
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
  fallback,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  fallback?: React.ReactNode;
}) {
  // El proveedor envuelve al guard para que este pueda leer el estado del
  // perfil sin repetir la consulta en cada hijo (onboarding, /status, etc.).
  return (
    <StaffStatusProvider>
      <AuthGuardInner requiredRole={requiredRole} fallback={fallback}>
        {children}
      </AuthGuardInner>
    </StaffStatusProvider>
  );
}

function AuthGuardInner({
  children,
  requiredRole,
  fallback,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  fallback?: React.ReactNode;
}) {
  const { status, session } = useAuth();
  const { state, profileStatus } = useStaffStatus();
  const router = useRouter();
  const pathname = usePathname();

  // `false` mientras carga o si el rol no coincide (evita parpadeo del contenido).
  const hasRequiredRole =
    !requiredRole ||
    (Array.isArray(requiredRole)
      ? !!session?.role && requiredRole.includes(session.role)
      : session?.role === requiredRole);

  const isStaff = status === "authenticated" && session?.role === "laborante";
  // Solo hay destino con un estado confirmado (`ready`); en `error` (o durante
  // un refresco) no se redirige: no se enruta con datos viejos o desconocidos.
  const target =
    isStaff && state === "ready" && profileStatus
      ? routeForStaffStatus(profileStatus)
      : null;

  useEffect(() => {
    // `replace` evita que "atrás" devuelva a una ruta protegida sin sesión.
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    // Sesión válida pero rol insuficiente → fuera del onboarding.
    if (status === "authenticated" && !hasRequiredRole) {
      router.replace("/");
      return;
    }
    // Estado del perfil conocido y fuera de su ruta → de vuelta a ella
    // (el aprobado puede recorrer todo el dashboard; los pasos `/paso-1`,
    // `/paso-2` y `/paso-3` cuentan como la misma ruta).
    if (target && shouldRedirect(target, pathname)) {
      router.replace(target);
    }
  }, [status, hasRequiredRole, target, pathname, router]);

  if (status !== "authenticated" || !hasRequiredRole) {
    return <>{fallback ?? <p>Cargando…</p>}</>;
  }

  // Laborante sin estado conocido: aún no se muestra nada (evita que un
  // pendiente vea el dashboard, o que un aprobado vea el formulario, un frame).
  // Si ya hay un estado y está refrescando, se conserva el último conocido
  // hasta que llegue el nuevo (la redirección se dispara al resolverse).
  if (isStaff && (state === "idle" || (state === "loading" && !profileStatus))) {
    return <>{fallback ?? <p>Cargando…</p>}</>;
  }

  return <>{children}</>;
}