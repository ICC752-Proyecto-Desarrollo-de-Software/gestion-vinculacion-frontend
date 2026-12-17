/**
 * Ruta inexistente (convención `not-found.tsx`).
 *
 * El UI vive en `src/components/ui/NotFound` para no meter componentes
 * escritos a mano en `app`.
 */
import NotFound from "@/components/ui/NotFound/NotFound";

export default function NotFoundPage() {
  return <NotFound />;
}
