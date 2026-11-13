"use client";

import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { useUpcomingActivities } from "@/modules/activities/hooks/useUpcomingActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import CoordinadorKpis from "@/modules/dashboard/components/CoordinadorKpis/CoordinadorKpis";

import styles from "./CoordinadorDashboard.module.css";

export default function CoordinadorDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  const { date, setDate } = useCalendarState();
  // Datos de actividades en el dominio; la fecha de navegación, en la vista.
  const { activities, loading, error } = useActivities(monthWindow(date));
  // "Próximas": regla de negocio de `activities` (compartida con el
  // dashboard del laborante, sin duplicar el filtrado aquí).
  const proximas = useUpcomingActivities(activities);

  return (
    <div className={styles.dashboard}>
      <h2 className={styles.dashboard__title}>Inicio</h2>
      <div className={styles.dashboard__grid}>
        {/* Columna izquierda: contenido principal */}
        <div className={styles["dashboard__main"]}>
          <CoordinadorKpis />

          <ActivityList
            title={"Próximas actividades"}
            activities={proximas}
            loading={loading}
            error={error}
            noActivitiesLabel="No tienes actividades programadas próximamente."
            onDetailsClick={(activity) => {
              if (activity.id !== undefined) {
                openActivityDetail(activity.id);
              }
            }}
          />
        </div>

        {/* Columna derecha: accesos rápidos y calendario */}
        <div className={styles.dashboard__sidebar}>
          <div className={styles["dashboard__sidebar-block"]}>
            <MiniCalendar
              events={activities}
              date={date}
              onDateChange={setDate}
              onOpenDetails={(ev) => openActivityDetail(ev.id)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
