"use client";

import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { useUpcomingActivities } from "@/modules/activities/hooks/useUpcomingActivities";
import { useInProgressActivities } from "@/modules/activities/hooks/useInProgressActivities";
import { useRecentActivities } from "@/modules/activities/hooks/useRecentActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import UpcomingActivities from "@/modules/activities/components/UpcomingActivities/UpcomingActivities";
import CoordinadorKpis from "@/modules/dashboard/components/CoordinadorKpis/CoordinadorKpis";
import type { Activity } from "@/modules/activities/types/activity";

import styles from "./CoordinadorDashboard.module.css";

export default function CoordinadorDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  const { date, setDate } = useCalendarState();
  // Datos de actividades en el dominio; la fecha de navegación, en la vista.
  const { activities, loading, error } = useActivities(monthWindow(date));

  // "Próximas", "En curso" y "Recientes": reglas de negocio de `activities`
  // compartidas con el dashboard del laborante, sin duplicar el filtrado aquí.
  const proximas = useUpcomingActivities(activities);
  const enCurso = useInProgressActivities(activities);
  const recientes = useRecentActivities(activities);

  const onDetailsClick = (activity: Activity) => {
    if (activity.id !== undefined) {
      openActivityDetail(activity.id);
    }
  };

  return (
    <div className={styles.dashboard}>
      <h2 className={styles.dashboard__title}>Inicio</h2>
      <div className={styles.dashboard__grid}>
        {/* Columna izquierda: contenido principal */}
        <div className={styles["dashboard__main"]}>
          <CoordinadorKpis />

          {/* En curso: solo si hay alguna, para no dejar una tarjeta vacía
              permanente debajo de los KPIs. */}
          {enCurso.length > 0 && (
            <ActivityList
              title={"Actividades en curso"}
              activities={enCurso}
              loading={loading}
              error={error}
              noActivitiesLabel="No tienes actividades en curso."
              onDetailsClick={onDetailsClick}
            />
          )}

          <ActivityList
            title={"Actividades recientes"}
            activities={recientes}
            loading={loading}
            error={error}
            noActivitiesLabel="Aún no tienes actividades realizadas."
            onDetailsClick={onDetailsClick}
          />
        </div>

        {/* Columna derecha: calendario y próximas actividades */}
        <div className={styles.dashboard__sidebar}>
          <div className={styles["dashboard__sidebar-block"]}>
            <MiniCalendar
              events={activities}
              date={date}
              onDateChange={setDate}
              onOpenDetails={(ev) => openActivityDetail(ev.id)}
            />
          </div>

          <UpcomingActivities
            activities={proximas}
            loading={loading}
            error={error}
            onSelectActivity={onDetailsClick}
          />
        </div>
      </div>
    </div>
  );
}
