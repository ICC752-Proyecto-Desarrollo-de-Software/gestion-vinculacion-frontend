"use client";

/**
 * Página de detalle de una actividad: `/actividades/detalle?id=<id>`.
 *
 * Ruta compartida (dentro de `(dashboard)`, fuera de `(coordinador)`): la
 * ven laborantes y coordinadores, porque ambos dashboards enlazan desde sus
 * listas. La protección de sesión la da el `AuthGuard` del layout externo.
 *
 * Usa **query param** y no `[id]` de ruta porque el proyecto buildea con
 * `output: "export"` (estático, servido por Nginx): con export no existen
 * rutas dinámicas cuyos ids solo se conocen en runtime (ver
 * `next.config.ts` y README → "Despliegue con Docker").
 *
 * La página es delgada: resuelve el id de la URL y monta `ActivityDetail`,
 * que concentra el `h1` (título de la actividad), la carga y las acciones.
 */
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import ActivityDetail from "@/modules/activities/components/ActivityDetail/ActivityDetail";

function DetalleContent() {
  // `useSearchParams` exige un `<Suspense>` cercano para poder prerenderizar.
  const params = useSearchParams();
  const id = params.get("id");

  // Sin `h1` propio a propósito: `ActivityDetail` lo renderiza con el título
  // de la actividad (y en sus estados de carga/error ya hay headings).
  return id ? (
    <ActivityDetail activityId={id} />
  ) : (
    <p role="alert">
      Falta el identificador de la actividad. Vuelve al inicio y selecciona una
      actividad desde el calendario o el listado.
    </p>
  );
}

export default function ActividadDetallePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4" role="status" aria-label="Cargando actividad">
          <Skeleton width="40%" height="1.75rem" />
          <Skeleton width="25%" height="1rem" />
          <Skeleton width="100%" height="9rem" radius="1rem" />
        </div>
      }
    >
      <DetalleContent />
    </Suspense>
  );
}
