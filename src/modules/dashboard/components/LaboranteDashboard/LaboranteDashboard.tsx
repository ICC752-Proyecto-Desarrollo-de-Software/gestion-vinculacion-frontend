"use client";

import { useState } from "react";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import { useUpcomingActivities } from "@/modules/activities/hooks/useUpcomingActivities";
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

import shared from "@/styles/shared.module.css";
import styles from "./LaboranteDashboard.module.css";

export default function LaboranteDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  // Horario del periodo vigente: fuente única para el card de horario y el
  // de comentario (una sola petición GET para toda la página). Las
  // mutaciones del comentario y la subida de planilla viven en el hook
  // (capa `student-staff`), no en esta vista.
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
  // Modal de carga de planilla (botón "Actualizar" del card de horario).
  const [uploadOpen, setUploadOpen] = useState(false);
  // Los datos de actividades viven en el dominio: el store solo trae la fecha.
  const { activities, loading: loadingActivities, error: errorActivities } =
    useActivities(monthWindow(date));
  // "Próximas": regla de negocio de `activities` (compartida con el
  // dashboard del coordinador, sin duplicar el filtrado aquí).
  const proximas = useUpcomingActivities(activities);

  return (
    <div className={styles.dashboard}>
      <h2 className={styles.dashboard__title}>Inicio</h2>

      <div className={styles.dashboard__grid}>
        {/* Columna Izquierda (Ocupa 2 columnas) */}
        <div className={styles["dashboard__main-content"]}>
          <LaboranteKpis />

          <ActivityList
            title={"Próximas actividades"}
            activities={proximas}
            loading={loadingActivities}
            error={errorActivities}
            noActivitiesLabel="No tienes actividades programadas próximamente."
            onDetailsClick={(activity) => {
              if (activity.id !== undefined) {
                openActivityDetail(activity.id);
              }
            }}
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

          {/* Comentario: solo con horario cargado; sin horario (404) el
              backend rechazaría PATCH/DELETE, así que se ofrece subirlo. */}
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

      {/* Subida de planilla: `applyUploaded` aplica la respuesta en memoria
          y repite el GET de confirmación con el backend. */}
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
