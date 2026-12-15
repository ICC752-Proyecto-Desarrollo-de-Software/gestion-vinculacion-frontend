"use client";

/**
 * Vista de `/linea-tiempo` (solo coordinador).
 *
 * Trae **todas** las actividades del rango elegido con `GET /activities/`
 * (el coordinador ve el listado completo; a diferencia del historial, aquí no
 * se usa `GET /application-call/my-activities`, que es exclusivo del
 * laborante) y las entrega al listado compartido `ActivityTimelineList` con
 * filtro y chip de **estado**: pasadas, en curso y futuras.
 *
 * El rango por defecto es el año en curso; se aplica tras el hidratar para
 * no divergir del HTML prerenderizado (el año se conoce en el cliente). No
 * hay selector de período: «Desde»/«Hasta» del listado (panel de filtros)
 * ajustan el rango y «Limpiar filtros» vuelve al año en curso. Un rango
 * inválido o mayor a 366 días se avisa aquí y no se consulta al backend.
 *
 * El route (`app/(dashboard)/(coordinador)/linea-tiempo/page.tsx`) solo la
 * monta: la vista vive en el módulo, como `InformesView` en `reports`.
 */
import { useEffect, useMemo, useState } from "react";

import { useActivityTimeline } from "@/modules/activities/hooks/useActivityTimeline";
import { activityPeriod } from "@/modules/activities/lib/capabilities";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import ActivityTimelineList, {
  type TimelineItem,
} from "@/modules/activities/components/ActivityTimelineList/ActivityTimelineList";

import styles from "./LineaTiempoView.module.css";

/** Ventana máxima que se pide al backend (mismo criterio que los informes). */
const MAX_RANGE_DAYS = 366;
const DAY_MS = 86_400_000;

/** Rango completo de un año en fechas locales `YYYY-MM-DD`. */
function yearRange(year: number): { from: string; to: string } {
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

export default function LineaTiempoView() {
  const { openActivityDetail } = useActivityDetail();

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  /** Marca que el rango por defecto ya se calculó en el cliente. */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const range = yearRange(new Date().getFullYear());
    setFrom(range.from);
    setTo(range.to);
    setReady(true);
  }, []);

  const handleResetDates = () => {
    const range = yearRange(new Date().getFullYear());
    setFrom(range.from);
    setTo(range.to);
  };

  /** `null` cuando el rango es utilizable; un mensaje cuando hay que corregirlo. */
  const rangeError = useMemo(() => {
    if (!from && !to) return null;

    const start = from ? new Date(`${from}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const end = to ? new Date(`${to}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
    if (Number.isNaN(start) || Number.isNaN(end)) return "Revisa las fechas del rango.";
    if (end < start) return "La fecha de término no puede ser anterior a la de inicio.";
    if (end - start > MAX_RANGE_DAYS * DAY_MS) {
      return `El rango no puede superar ${MAX_RANGE_DAYS} días.`;
    }
    return null;
  }, [from, to]);

  const enabled = ready && !rangeError;
  const { activities, loading, error, refresh } = useActivityTimeline(from, to, enabled);

  const items = useMemo<TimelineItem[]>(
    () => activities.map((activity) => ({ activity, period: activityPeriod(activity) })),
    [activities],
  );

  return (
    <>
      {rangeError && (
        <p className={styles.error} role="alert">
          {rangeError}
        </p>
      )}

      <ActivityTimelineList
        items={items}
        loading={loading || !ready}
        error={error}
        refresh={refresh}
        emptyLabel="No hay actividades en este rango."
        withStatus
        from={from}
        to={to}
        onFromChange={setFrom}
        onToChange={setTo}
        onResetDates={handleResetDates}
        defaultOrder="date-asc"
        onDetails={(activity) => {
          if (activity.id !== undefined) {
            openActivityDetail(activity.id);
          }
        }}
      />
    </>
  );
}
