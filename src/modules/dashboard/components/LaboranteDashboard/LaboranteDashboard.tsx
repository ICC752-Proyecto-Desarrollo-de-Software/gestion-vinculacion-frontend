"use client";

import { useState } from "react";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import UpcomingActivities from "@/modules/activities/components/UpcomingActivities/UpcomingActivities";
import { useUpcomingActivities } from "@/modules/activities/hooks/useUpcomingActivities";
import { useInProgressActivities } from "@/modules/activities/hooks/useInProgressActivities";
import { useRecentActivities } from "@/modules/activities/hooks/useRecentActivities";
import HorarioAcademico from "@/modules/student-staff/components/AcademicSchedule/AcademicSchedule";
import ScheduleComment from "@/modules/student-staff/components/ScheduleComment/ScheduleComment";
import ScheduleUploadModal from "@/modules/student-staff/components/ScheduleUploadModal/ScheduleUploadModal";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { useMyAvailability } from "@/modules/student-staff/hooks/useMyAvailability";
import LaboranteKpis from "@/modules/dashboard/components/LaboranteKpis/LaboranteKpis";
import type { Activity } from "@/modules/activities/types/activity";

import shared from "@/styles/shared.module.css";
import styles from "./LaboranteDashboard.module.css";

export default function LaboranteDashboard() {
  const { openActivityDetail } = useActivityDetail();
  const {
    schedule,
    loading,
    error,
    refresh,
    period,
    saveComment,
    deleteComment,
    applyUploaded,
  } = useMyAvailability();
  const { date, setDate } = useCalendarState();
  const [uploadOpen, setUploadOpen] = useState(false);

  const { activities, loading: loadingActivities, error: errorActivities } =
    useActivities(monthWindow(date));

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
        {/* Columna Izquierda (Ocupa 2 columnas) */}
        <div className={styles["dashboard__main-content"]}>
          <LaboranteKpis />

          {enCurso.length > 0 && (
            <ActivityList
              title={"Actividades en curso"}
              activities={enCurso}
              loading={loadingActivities}
              error={errorActivities}
              noActivitiesLabel="No tienes actividades en curso."
              onDetailsClick={onDetailsClick}
            />
          )}

          <ActivityList
            title={"Actividades recientes"}
            activities={recientes}
            loading={loadingActivities}
            error={errorActivities}
            noActivitiesLabel="Aún no tienes actividades realizadas."
            onDetailsClick={onDetailsClick}
          />

          <HorarioAcademico
            schedule={schedule}
            loading={loading}
            error={error}
            onRefresh={() => void refresh()}
            onUpdateClick={() => setUploadOpen(true)}
          />
        </div>

        {/* Columna Derecha (Ocupa 1 columna) */}
        <div className={styles["dashboard__sidebar"]}>
          <MiniCalendar
            events={activities}
            date={date}
            onDateChange={setDate}
            onOpenDetails={(ev) => openActivityDetail(ev.id)}
          />

          <UpcomingActivities
            activities={proximas}
            loading={loadingActivities}
            error={errorActivities}
            onSelectActivity={onDetailsClick}
          />

          {!loading && schedule && (
            <ScheduleComment
              comment={schedule.schedule_comments}
              onSave={saveComment}
              onDelete={deleteComment}
            />
          )}
          {!loading && !schedule && !error && (
            <p className={`${shared.card} ${styles["dashboard__comment-hint"]}`}>
              Usa “Actualizar” en la tarjeta de horario para cargar tu planilla
              y poder agregar un comentario sobre tu disponibilidad.
            </p>
          )}
        </div>
      </div>

      <ScheduleUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        year={period.year}
        semester={period.semester}
        onUploaded={applyUploaded}
      />
    </div>
  );
}
