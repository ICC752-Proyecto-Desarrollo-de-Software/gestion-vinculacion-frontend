"use client";

/**
 * Boundary de errores de la aplicación (convención `error.tsx`).
 *
 * Captura excepciones renderizadas por debajo del root layout y ofrece un
 * reintento (`reset()` de Next). El UI vive en `src/components/ui/ErrorState`
 * para no meter componentes escritos a mano en `app`.
 */
import ErrorState from "@/components/ui/ErrorState/ErrorState";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // El detalle (`error`) se registra en consola por Next; aquí no se filtra a la UI.
  return <ErrorState onRetry={reset} />;
}
