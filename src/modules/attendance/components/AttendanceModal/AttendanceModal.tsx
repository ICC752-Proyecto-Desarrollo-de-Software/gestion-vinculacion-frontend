"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import Modal from "@/components/ui/Modal/Modal";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";
import { formatActivityDate, isActivityEnded } from "@/modules/activities/lib/date";

import { useAttendance } from "../../hooks/useAttendance";
import {
  ATTENDANCE_EDITABLE_HOURS_ENABLED,
  ATTENDANCE_OBSERVATIONS_ENABLED,
} from "../../lib/capabilities";
import {
  buildUpdates,
  countDraftAttendance,
  formatHours,
  toDraft,
} from "../../lib/attendance";
import type {
  AttendanceActivityMeta,
  AttendanceDraftValue,
  AttendanceRecord,
  AttendanceStatus,
} from "../../types/attendance";
import AttendanceRow from "../AttendanceRow/AttendanceRow";
import styles from "./AttendanceModal.module.css";

export interface AttendanceModalProps {
  open: boolean;
  /** Actividad abierta; `null` cierra el modal. */
  activityId: string | null;
  /** Datos de encabezado que conoce el caller. */
  activityMeta: AttendanceActivityMeta | null;
  onClose: () => void;
}

/**
 * Modal de registro de asistencia por actividad.
 *
 * Se monta una sola vez en el layout del dashboard (ver `AttendanceProvider`).
 * Carga la asistencia al abrir, mantiene un borrador editable y guarda todas
 * las filas modificadas en un único PATCH.
 */
export default function AttendanceModal({
  open,
  activityId,
  activityMeta,
  onClose,
}: AttendanceModalProps) {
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
  const notFinished = Boolean(
    activityMeta?.start &&
      !isActivityEnded(activityMeta.start, activityMeta.end) &&
      !isCanceled,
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
  const disabled = saving || isCanceled;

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

  const handleClose = useCallback(() => {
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

  const handleSave = async () => {
    if (!hasChanges || disabled) return;

    setSuccess(null);
    try {
      await save(updates);
      setSuccess("Asistencia guardada correctamente.");
    } catch {
      // `saveError` ya contiene el mensaje que se muestra en el footer.
    }
  };

  const subtitle =
    activityMeta?.title ?? (activityId ? `Actividad ${activityId}` : undefined);
  const dateLabel = activityMeta?.start
    ? formatActivityDate(activityMeta.start)
    : undefined;

  const footer = (
    <div className={styles.footer}>
      <p className={styles.feedback} role="status" aria-live="polite">
        {success ?? saveError ?? ""}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={shared["btn-secondary"]}
          onClick={handleClose}
          disabled={saving}
        >
          Cancelar
        </button>
        <button
          type="button"
          className={shared["btn-primary"]}
          onClick={() => void handleSave()}
          disabled={!hasChanges || disabled}
        >
          {saving ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        <span className={styles.title}>
          Registrar asistencia
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          {dateLabel && <span className={styles.subtitle}>{dateLabel}</span>}
        </span>
      }
      footer={footer}
      closeLabel="Cerrar registro de asistencia"
      focusKey={activityId ?? undefined}
      dialogClassName={styles.dialog}
    >
      {isCanceled && (
        <p className={styles.notice} role="status">
          La actividad está cancelada. La asistencia solo puede consultarse.
        </p>
      )}

      {notFinished && (
        <p className={styles.warning} role="status">
          La actividad aún no finaliza. Puedes registrar asistencia, pero
          verifica que haya concluido antes de guardar.
        </p>
      )}

      {activityMeta?.location && (
        <p className={styles.location}>{activityMeta.location}</p>
      )}

      {loading && (
        <div
          className={styles.loading}
          role="status"
          aria-label="Cargando asistencia"
        >
          <Skeleton width="45%" height="1.5rem" />
          <Skeleton width="100%" height="4.5rem" radius="0.75rem" />
          <Skeleton width="100%" height="4.5rem" radius="0.75rem" />
          <Skeleton width="100%" height="4.5rem" radius="0.75rem" />
        </div>
      )}

      {!loading && error && (
        <ErrorState
          title="No se pudo cargar la asistencia"
          message={error}
          onRetry={() => void refresh()}
        />
      )}

      {!loading && !error && data && (
        <>
          <div className={styles.summary} aria-live="polite">
            <span className={styles.chip}>
              <strong>{totals.totalAssigned}</strong> asignados
            </span>
            <span className={`${styles.chip} ${styles["chip--success"]}`}>
              <strong>{totals.totalAttended}</strong> asistieron
            </span>
            <span className={styles.chip}>
              <strong>{totals.totalPending}</strong> pendientes
            </span>
            <span className={styles.chip}>
              <strong>{formatHours(data.durationHours)}</strong> de actividad
            </span>
          </div>

          {data.records.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>
                Esta actividad no tiene laborantes asignados.
              </p>
              <p className={styles.emptyText}>
                Asigna laborantes desde{" "}
                <Link href="/convocatorias" className={styles.link} onClick={onClose}>
                  Convocatorias
                </Link>{" "}
                para poder registrar su asistencia.
              </p>
            </div>
          ) : (
            <div className={styles.table}>
              <div className={styles.tableHead} aria-hidden="true">
                <span>Laborante</span>
                <span>Asistencia</span>
                <span>Horas</span>
              </div>

              {data.records.map((record) => {
                const value = draft[record.idStaff] ?? {
                  status: record.status,
                  hoursWorked: record.hoursWorked,
                  observations: record.observations ?? "",
                };

                return (
                  <AttendanceRow
                    key={record.idStaff}
                    record={record}
                    value={value}
                    durationHours={data.durationHours}
                    disabled={disabled}
                    onStatusChange={(status) =>
                      handleStatusChange(record, status)
                    }
                    onHoursChange={(hours) =>
                      handleHoursChange(record, hours)
                    }
                    onObservationsChange={(observations) =>
                      handleObservationsChange(record, observations)
                    }
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
