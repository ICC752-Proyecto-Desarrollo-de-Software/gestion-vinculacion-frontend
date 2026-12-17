"use client";

/**
 * Historial de actividades del laborante: listado de actividades asistidas.
 *
 * Este componente solo aporta los **datos** (`useActivityHistory`, RF-19:
 * horas y honorarios de las asignaciones propias) y los entrega al listado
 * compartido `ActivityTimelineList`, que resuelve filtros, resumen y tarjetas.
 */
import { useMemo, useState } from "react";

import { useActivityHistory } from "../../hooks/useActivityHistory";
import { useActivityDetail } from "../../providers/activity-detail-provider";
import ActivityTimelineList, {
  type TimelineItem,
} from "../ActivityTimelineList/ActivityTimelineList";

export default function ActivityHistory() {
  const { rows, loading, error, refresh } = useActivityHistory();
  const { openActivityDetail } = useActivityDetail();

  // El rango vive aquí porque el listado lo pinta como filtro controlado.
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const items = useMemo<TimelineItem[]>(
    () =>
      rows.map((row) => ({
        activity: row.activity,
        hours: row.hours,
        payment: row.payment,
        attendance: row.attendance,
      })),
    [rows],
  );

  return (
    <ActivityTimelineList
      items={items}
      loading={loading}
      error={error}
      refresh={refresh}
      emptyLabel="Aún no tienes actividades realizadas."
      errorTitle="No se pudo cargar el historial"
      withAttendance
      from={from}
      to={to}
      onFromChange={setFrom}
      onToChange={setTo}
      onResetDates={() => {
        setFrom("");
        setTo("");
      }}
      defaultOrder="date-desc"
      onDetails={(activity) => {
        if (activity.id !== undefined) {
          openActivityDetail(activity.id);
        }
      }}
    />
  );
}
