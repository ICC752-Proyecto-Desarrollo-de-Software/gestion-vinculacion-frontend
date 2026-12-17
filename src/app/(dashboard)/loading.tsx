/**
 * Fallback de carga del segmento `(dashboard)` (convención `loading.tsx`).
 *
 * Cubre todas las rutas del dashboard (incluidos los grupos de rol) mientras
 * Next resuelve la navegación; es el mismo skeleton que usan los guards, así
 * no hay parpadeo entre estados.
 */
import PageSkeleton from "@/components/layout/PageSkeleton/PageSkeleton";

export default function DashboardLoading() {
  return <PageSkeleton />;
}
