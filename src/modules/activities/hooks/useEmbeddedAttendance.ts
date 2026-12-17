"use client";

/**
 * Consulta de asistencia de la pestaña «Asistentes» de `ActivityDetail`.
 *
 * concentra:
 *  - la consulta de asistencia (`useAttendance`), habilitada solo para
 *    coordinador en actividad finalizada;
 *  - datos derivados: mapa email → estado, totales (`countAttendance`) y el
 *    encabezado que el formulario muestra sobre la actividad.
 *
 * El pliegue/confirmación del formulario vive en la hoja apilada
 * (`useAttendanceSheet` → `AttendanceSheet`), no aquí: el detalle solo
 * refresca los datos tras guardar (`handleAttendanceSaved`).
 */
import { useCallback, useMemo } from "react";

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

  const attendanceActivityId =
    isCoordinator && canRegisterAttendance && activityId != null
      ? String(activityId)
      : null;
  const { data: attendanceData, refresh: refreshAttendance } =
    useAttendance(attendanceActivityId);

  // Tras guardar en la hoja apilada: refresca la lista y los totales.
  const handleAttendanceSaved = useCallback(async () => {
    await refreshAttendance();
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

  return {
    canRegisterAttendance,
    attendanceData,
    handleAttendanceSaved,
    attendanceStatusByEmail,
    attendanceMeta,
    attendanceTotals,
  };
}
