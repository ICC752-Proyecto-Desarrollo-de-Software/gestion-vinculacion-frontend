"use client";

/**
 * Registro de asistencia embebido en la pestaña «Asistentes» de
 * `ActivityDetail` (sin segundo `<dialog>`).
 *
 * concentra:
 *  - el pliegue del formulario (`attendanceOpen`) y el aviso de borrador
 *    sin guardar (`attendanceDirty`), con la confirmación compartida por el
 *    botón de plegado, el cambio de pestaña y el icono de editar;
 *  - la consulta de asistencia (`useAttendance`), habilitada solo para
 *    coordinador en actividad finalizada;
 *  - datos derivados: mapa email → estado, totales (`countAttendance`) y el
 *    encabezado que el formulario muestra sobre la actividad.
 *
 * El estado se resetea al cambiar de actividad (la ficha reutiliza el
 * componente; un borrador abierto se descarta).
 */
import { useCallback, useEffect, useMemo, useState } from "react";

import { isActivityFinished } from "@/modules/activities/lib/date";
import type { Activity } from "@/modules/activities/types/activity";
import { useAttendance } from "@/modules/attendance/hooks/useAttendance";
import { countAttendance } from "@/modules/attendance/lib/attendance";
import type { AttendanceStatus } from "@/modules/attendance/types/attendance";

interface UseEmbeddedAttendanceOptions {
  activity: Activity | null;
  isCoordinator: boolean;
}

export function useEmbeddedAttendance({
  activity,
  isCoordinator,
}: UseEmbeddedAttendanceOptions) {
  const activityId = activity?.id;
  const canRegisterAttendance = Boolean(
    activity && isActivityFinished(activity),
  );

  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [attendanceDirty, setAttendanceDirty] = useState(false);

  // Reset al cambiar de actividad: si había borrador, se descarta.
  useEffect(() => {
    setAttendanceOpen(false);
    setAttendanceDirty(false);
  }, [activityId]);

  const attendanceActivityId =
    isCoordinator && canRegisterAttendance && activityId != null
      ? String(activityId)
      : null;
  const { data: attendanceData, refresh: refreshAttendance } =
    useAttendance(attendanceActivityId);

  const handleAttendanceDirtyChange = useCallback((dirty: boolean) => {
    setAttendanceDirty(dirty);
  }, []);

  const handleAttendanceSaved = useCallback(async () => {
    await refreshAttendance();
    setAttendanceDirty(false);
    setAttendanceOpen(false);
  }, [refreshAttendance]);

  const attendanceStatusByEmail = useMemo(() => {
    const statuses = new Map<string, AttendanceStatus>();
    for (const record of attendanceData?.records ?? []) {
      statuses.set(record.email.toLowerCase(), record.status);
    }
    return statuses;
  }, [attendanceData]);

  /** Encabezado que conoce el detalle y le pasa al formulario de asistencia. */
  const attendanceMeta = useMemo(
    () =>
      activity
        ? {
            title: activity.title,
            start: activity.start,
            end: activity.end,
            location: activity.location,
            status: activity.status,
            hourlyPayment: activity.hourlyPayment,
          }
        : null,
    [activity],
  );

  const attendanceTotals = useMemo(
    () => countAttendance(attendanceData?.records ?? []),
    [attendanceData],
  );

  /**
   * Descarta el borrador solo si no hay cambios o el usuario confirma.
   * Compartido por el botón de plegado, el cambio de pestaña y editar.
   */
  const confirmDiscardAttendance = () =>
    !attendanceDirty ||
    window.confirm("Hay cambios sin guardar. ¿Descartar los cambios?");

  /** Alterna el formulario de asistencia embebido en «Asistentes». */
  const toggleAttendance = () => {
    if (attendanceOpen && !confirmDiscardAttendance()) return;
    setAttendanceOpen((prev) => !prev);
  };

  return {
    canRegisterAttendance,
    attendanceData,
    attendanceOpen,
    setAttendanceOpen,
    attendanceDirty,
    handleAttendanceDirtyChange,
    handleAttendanceSaved,
    attendanceStatusByEmail,
    attendanceMeta,
    attendanceTotals,
    confirmDiscardAttendance,
    toggleAttendance,
  };
}
