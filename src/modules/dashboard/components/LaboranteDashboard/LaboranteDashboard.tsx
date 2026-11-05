"use client";

import { useMemo, useState } from "react";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import HorarioAcademico from "@/modules/student-staff/components/AcademicSchedule/AcademicSchedule";
import ScheduleComment from "@/modules/student-staff/components/ScheduleComment/ScheduleComment";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";

import styles from "./LaboranteDashboard.module.css";

export default function LaboranteDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  // Comentario único del laborante (estado local, sin persistencia).
  const [comentario, setComentario] = useState<string | null>(null);
  const { date, setDate } = useCalendarState();
  // Los datos de actividades viven en el dominio: el store solo trae la fecha.
  const { activities, loading, error } = useActivities(monthWindow(date));

  // "Próximas": las del rango del mes que aún no empezaron, en orden ascendente.
  const proximas = useMemo(() => {
    const ahora = Date.now();
    return activities
      .filter((activity) => new Date(activity.start).getTime() >= ahora)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [activities]);


  return (
     <div className={styles.dashboard}>
      <h2 className={styles.dashboard__title}>Inicio</h2>

      <div className={styles.dashboard__grid}>
        {/* Columna Izquierda (Ocupa 2 columnas) */}
        <div className={styles["dashboard__main-content"]}>
          <ActivityList
            title={"Próximas actividades"}
            activities={proximas}
            loading={loading}
            error={error}
            onDetailsClick={(activity) => {
              if (activity.id !== undefined) {
                openActivityDetail(activity.id);
              }
            }}
          />
          
          <HorarioAcademico />
        </div>

        {/* Columna Derecha (Ocupa 1 columna) */}
        <div className={styles.dashboard__sidebar}>
          <MiniCalendar
            events={activities}
            date={date}
            onDateChange={setDate}
            onOpenDetails={(ev) => openActivityDetail(ev.id)}
          />
          <ScheduleComment
            comment={comentario}
            onSave={setComentario}
            onDelete={() => setComentario(null)}
          />
        </div>
      </div>
    </div>
  );
}
