"use client";

/**
 * Lógica del formulario de registro de asistencia por actividad.
 *
 * Concentra todo el estado que antes vivía en `AttendanceModal` (borrador
 * editable, totales, updates y guardado) para que el mismo formulario sirva
 * tanto en el `<dialog>` del modal como embebido en la pestaña «Asistentes»
 * del detalle de actividad.
 *
 * `onDirtyChange` avisa al caller cada vez que hay cambios sin guardar: así
 * quien desmonta el formulario (cambio de pestaña/actividad) puede pedir
 * confirmación antes de perder el borrador.
 *
 * @example
 * const form = useAttendanceForm({ activityId, activityMeta, onClose });
 */
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ATTENDANCE_EDITABLE_HOURS_ENABLED,
  ATTENDANCE_OBSERVATIONS_ENABLED,
} from "../lib/capabilities";
import {
  buildUpdates,
  countDraftAttendance,
  toDraft,
} from "../lib/attendance";
import type {
  AttendanceActivityMeta,
  AttendanceDraftValue,
  AttendanceRecord,
  AttendanceStatus,
} from "../types/attendance";

import { useAttendance } from "./useAttendance";
import { isActivityEnded } from "@/modules/activities/lib/date";

export interface UseAttendanceFormArgs {
  /** Actividad cuya asistencia se edita; `null` mientras no hay formulario. */
  activityId: string | null;
  /** Datos de encabezado que conoce el caller (estado, fechas, lugar). */
  activityMeta: AttendanceActivityMeta | null;
  /** Cierra (o pliega) el formulario. */
  onClose: () => void;
  /** Reporta si hay borrador sin guardar; `false` al cerrar o desmontar. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Se ejecuta después de guardar exitosamente. */
  onSaved?: () => void | Promise<void>;
}

export interface UseAttendanceFormResult {
  /** Asistencia cargada; `null` mientras carga o si no hay actividad. */
  data: ReturnType<typeof useAttendance>["data"];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Fallo de carga; `null` si no hubo error. */
  error: string | null;
  /** `true` mientras el PATCH está en vuelo. */
  saving: boolean;
  /** Fallo del último guardado; `null` si no hubo error. */
  saveError: string | null;
  /** Mensaje de éxito del último guardado; `null` si no hubo. */
  success: string | null;
  /** Repite la consulta de la actividad actual. */
  refresh: () => Promise<void>;
  /** Borrador actual por `idStaff`. */
  draft: Record<number, AttendanceDraftValue>;
  /** Contadores vivos (asignados / asistieron / pendientes). */
  totals: {
    totalAssigned: number;
    totalAttended: number;
    totalPending: number;
  };
  /** `true` si el borrador difiere de lo guardado. */
  hasChanges: boolean;
  /** Bloquea la edición: guardando o actividad cancelada. */
  disabled: boolean;
  handleStatusChange: (record: AttendanceRecord, status: AttendanceStatus) => void;
  handleHoursChange: (record: AttendanceRecord, hours: number) => void;
  handleObservationsChange: (
    record: AttendanceRecord,
    observations: string,
  ) => void;
  /** Guarda solo las filas modificadas. Propaga el error al caller. */
  handleSave: () => Promise<void>;
  /** Cierra si no hay cambios sin guardar (pide confirmación si los hay). */
  requestClose: () => void;
}

export function useAttendanceForm({
  activityId,
  activityMeta,
  onClose,
  onDirtyChange,
  onSaved,
}: UseAttendanceFormArgs): UseAttendanceFormResult {
  const { data, loading, error, saving, saveError, refresh, save } =
    useAttendance(activityId);

  const [draft, setDraft] = useState<Record<number, AttendanceDraftValue>>({});
  const [success, setSuccess] = useState<string | null>(null);

  // Cada actividad nueva parte con los valores que devolvió el backend.
  useEffect(() => {
    if (!data) {
      setDraft({});
      return;
    }
    setDraft(toDraft(data.records));
  }, [data]);

  // Al cerrar o cambiar de actividad se limpia el mensaje de éxito.
  useEffect(() => {
    setSuccess(null);
  }, [activityId]);

  const isCanceled = activityMeta?.status === "cancelada";
  const isNotFinished = Boolean(
    activityMeta?.start &&
      activityMeta.status !== "finalizada" &&
      !isActivityEnded(activityMeta.start, activityMeta.end),
  );

  const totals = useMemo(() => {
    if (!data) {
      return { totalAssigned: 0, totalAttended: 0, totalPending: 0 };
    }
    const live = countDraftAttendance(data.records, draft);
    return {
      ...live,
      totalAssigned: Math.max(data.totalAssigned, live.totalAssigned),
    };
  }, [data, draft]);

  const updates = useMemo(() => {
    if (!data) return [];
    return buildUpdates(data, draft, {
      editableHours: ATTENDANCE_EDITABLE_HOURS_ENABLED,
      observations: ATTENDANCE_OBSERVATIONS_ENABLED,
    });
  }, [data, draft]);

  const hasChanges = updates.length > 0;
  const disabled = saving || isCanceled || isNotFinished;

  // Avisa al caller si hay cambios sin guardar; `false` al cerrar/desmontar.
  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const handleStatusChange = useCallback(
    (record: AttendanceRecord, status: AttendanceStatus) => {
      setSuccess(null);
      setDraft((current) => {
        const previous = current[record.idStaff];
        const base = previous ?? {
          status: record.status,
          hoursWorked: record.hoursWorked,
          observations: record.observations ?? "",
        };

        const hoursWorked =
          status === "attended"
            ? base.hoursWorked > 0
              ? base.hoursWorked
              : record.hoursWorked > 0
                ? record.hoursWorked
                : (data?.durationHours ?? 0)
            : 0;

        return {
          ...current,
          [record.idStaff]: { ...base, status, hoursWorked },
        };
      });
    },
    [data],
  );

  const handleHoursChange = useCallback(
    (record: AttendanceRecord, hours: number) => {
      setSuccess(null);
      setDraft((current) => {
        const base = current[record.idStaff] ?? {
          status: record.status,
          hoursWorked: record.hoursWorked,
          observations: record.observations ?? "",
        };
        return {
          ...current,
          [record.idStaff]: { ...base, hoursWorked: hours },
        };
      });
    },
    [],
  );

  const handleObservationsChange = useCallback(
    (record: AttendanceRecord, observations: string) => {
      setSuccess(null);
      setDraft((current) => {
        const base = current[record.idStaff] ?? {
          status: record.status,
          hoursWorked: record.hoursWorked,
          observations: record.observations ?? "",
        };
        return {
          ...current,
          [record.idStaff]: { ...base, observations },
        };
      });
    },
    [],
  );

  const handleSave = useCallback(async () => {
    if (!hasChanges || disabled) return;

    setSuccess(null);
    try {
      await save(updates);
      setSuccess("Asistencia guardada correctamente.");
      await onSaved?.();
    } catch {
      // `saveError` ya contiene el mensaje que se muestra junto a las acciones.
    }
  }, [hasChanges, disabled, save, updates, onSaved]);

  const requestClose = useCallback(() => {
    if (saving) return;

    if (
      hasChanges &&
      typeof window !== "undefined" &&
      !window.confirm("Hay cambios sin guardar. ¿Descartar los cambios?")
    ) {
      return;
    }

    onClose();
  }, [saving, hasChanges, onClose]);

  return {
    data,
    loading,
    error,
    saving,
    saveError,
    success,
    refresh,
    draft,
    totals,
    hasChanges,
    disabled,
    handleStatusChange,
    handleHoursChange,
    handleObservationsChange,
    handleSave,
    requestClose,
  };
}
