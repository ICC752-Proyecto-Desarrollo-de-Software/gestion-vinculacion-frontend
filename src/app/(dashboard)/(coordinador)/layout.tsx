/**
 * Layout del route group `(coordinador)`.
 *
 * Agrupa las rutas de gestión (solo coordinador) sin alterar la URL:
 * `src/app/(dashboard)/(coordinador)/informes/page.tsx` sigue sirviendo
 * `/informes`.
 *
 * Al anidarse dentro del layout de `(dashboard)`, el sidebar y el footer siguen
 * visibles y no se duplica la consulta de perfil (la hace el `AuthGuard` externo).
 */
import RoleGuard from "@/modules/auth/components/RoleGuard";
import PageSkeleton from "@/components/layout/PageSkeleton/PageSkeleton";

export default function CoordinadorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard requiredRole="coordinador" fallback={<PageSkeleton />}>
      {children}
    </RoleGuard>
  );
}
