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
import { useAuth } from "./auth-provider";

/**
 * Envuelve contenido que requiere sesión.
 *
 * Comportamiento según `status`:
 *  - `loading`: muestra "Cargando…" (no redirige aún).
 *  - `unauthenticated`: redirige a `/login` y muestra "Cargando…" mientras tanto.
 *  - `authenticated`: renderiza `children`.
 *
 * @param props.children - Contenido protegido.
 *
 * @example
 * // app/(dashboard)/layout.tsx
 * export default function Layout({ children }: { children: React.ReactNode }) {
 *   return <AuthGuard>{children}</AuthGuard>;
 * }
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // `replace` evita que "atrás" devuelva a una ruta protegida sin sesión.
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated") return <p>Cargando…</p>;
  return <>{children}</>;
}
