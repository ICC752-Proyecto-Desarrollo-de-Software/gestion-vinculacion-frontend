"use client";

import { useCallback, useMemo, useState } from "react";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";
import HorarioAcademico from "@/modules/student-staff/components/AcademicSchedule/AcademicSchedule";
import ScheduleComment from "@/modules/student-staff/components/ScheduleComment/ScheduleComment";
import ScheduleUploadModal from "@/modules/student-staff/components/ScheduleUploadModal/ScheduleUploadModal";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { useMyAvailability } from "@/modules/student-staff/hooks/useMyAvailability";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { AcademicScheduleResponse } from "@/modules/student-staff/types/schedule";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";

import shared from "@/styles/shared.module.css";
import styles from "./LaboranteDashboard.module.css";

export default function LaboranteDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  // Sesión del laborante: la exigen las mutaciones del comentario.
  const { user } = useAuth();
  // Horario del periodo vigente: fuente única para el card de horario y el
  // de comentario (una sola petición GET para toda la página).
  const {
    schedule,
    loading,
    error,
    refresh,
    period,
    setSchedule,
  } = useMyAvailability();
  const { date, setDate } = useCalendarState();
  // Modal de carga de planilla (botón "Actualizar" del card de horario).
  const [uploadOpen, setUploadOpen] = useState(false);
  // Los datos de actividades viven en el dominio: el store solo trae la fecha.
  const { activities, loading: loadingActivities, error: errorActivities } =
    useActivities(monthWindow(date));

  // Guarda (crea/edita) el comentario vía PATCH y actualiza con la respuesta
  // del backend (sin refetch). Los errores se propagan: `ScheduleComment`
  // los muestra inline y mantiene el formulario abierto.
  const saveComment = useCallback(
    async (text: string) => {
      if (!user) throw new Error(SESSION_EXPIRED_MESSAGE);
      const updated = await studentStaffApi.updateMyScheduleComment(
        user,
        period.year,
        period.semester,
        text,
      );
      setSchedule(updated);
    },
    [user, period.year, period.semester, setSchedule],
  );

  // Subida de planilla: primero aplica la respuesta del POST (cambio
  // inmediato) y en seguida repite el GET como confirmación — la fuente de
  // verdad es el backend, igual que al recargar la página.
  const handleUploaded = useCallback(
    async (updated: AcademicScheduleResponse) => {
      setSchedule(updated);
      await refresh();
    },
    [setSchedule, refresh],
  );

  // Elimina el comentario vía DELETE (deja `schedule_comments` en null).
  const deleteComment = useCallback(async () => {
    if (!user) throw new Error(SESSION_EXPIRED_MESSAGE);
    const updated = await studentStaffApi.deleteMyScheduleComment(
      user,
      period.year,
      period.semester,
    );
    setSchedule(updated);
  }, [user, period.year, period.semester, setSchedule]);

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
            loading={loadingActivities}
            error={errorActivities}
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
        <div className={styles.dashboard__sidebar}>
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

      {/* Subida de planilla: la respuesta actualiza en memoria y un GET de
          confirmación trae el horario tal como quedó en el backend. */}
      <ScheduleUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        year={period.year}
        semester={period.semester}
        onUploaded={handleUploaded}
      />
    </div>
  );
}
