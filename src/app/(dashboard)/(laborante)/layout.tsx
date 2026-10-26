/**
 * Layout del route group `(laborante)`.
 *
 * Agrupa las rutas personales del laborante (historial y constancias) sin
 * alterar la URL: `src/app/(dashboard)/(laborante)/historial/page.tsx` sigue
 * sirviendo `/historial`.
 *
 * Al anidarse dentro del layout de `(dashboard)`, el sidebar y el footer siguen
 * visibles y no se duplica la consulta de perfil (la hace el `AuthGuard` externo).
 */
import RoleGuard from "@/modules/auth/components/RoleGuard";

export default function LaboranteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard requiredRole="laborante">{children}</RoleGuard>;
}
