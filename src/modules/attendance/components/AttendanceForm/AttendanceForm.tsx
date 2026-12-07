"use client";

/**
 * Formulario de registro de asistencia por actividad.
 *
 * Es el contenido compartido entre el `<dialog>` de `AttendanceModal` (panel
 * `/actividades`) y la pestaña «Asistentes» del detalle de actividad, donde va
 * embebido sin segundo modal.
 *
 * - `AttendanceFormBody`: avisos, resumen, estado vacío y tabla de filas.
 * - `AttendanceFormActions`: mensaje de éxito/error + Cancelar / Guardar.
 * - `AttendanceForm` (default): cuerpo + acciones al final, con las filas
 *   apiladas (`stacked`) porque dentro del side sheet no entra el grid de
 *   tres columnas.
 */
import Link from "next/link";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";
import { isActivityEnded } from "@/modules/activities/lib/date";

import { useAttendanceForm } from "../../hooks/useAttendanceForm";
import type { UseAttendanceFormResult } from "../../hooks/useAttendanceForm";
import { formatHours } from "../../lib/attendance";
import type { AttendanceActivityMeta } from "../../types/attendance";
import AttendanceRow from "../AttendanceRow/AttendanceRow";
import styles from "./AttendanceForm.module.css";

export interface AttendanceFormBodyProps {
  form: UseAttendanceFormResult;
  activityMeta: AttendanceActivityMeta | null;
  /** Filas apiladas: oculta la cabecera de columnas (hoja angosta). */
  stacked?: boolean;
  /** Cierra/pliega al pulsar el link a Convocatorias del estado vacío. */
  onLinkClose?: () => void;
}

/** Cuerpo del formulario: avisos, resumen, vacío y tabla. */
export function AttendanceFormBody({
  form,
  activityMeta,
  stacked = false,
  onLinkClose,
}: AttendanceFormBodyProps) {
  const {
    data,
    loading,
    error,
    refresh,
    draft,
    totals,
    disabled,
    handleStatusChange,
    handleHoursChange,
    handleObservationsChange,
  } = form;

  const isCanceled = activityMeta?.status === "cancelada";
  const notFinished = Boolean(
    activityMeta?.start &&
      activityMeta.status !== "finalizada" &&
      !isActivityEnded(activityMeta.start, activityMeta.end) &&
      !isCanceled,
  );

  return (
    <>
      {isCanceled && (
        <p className={styles.notice} role="status">
          La actividad está cancelada. La asistencia solo puede consultarse.
        </p>
      )}

      {notFinished && (
        <p className={styles.warning} role="status">
          La actividad aún no ha finalizado. El registro de asistencia estará
          disponible cuando la actividad termine.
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
          {!stacked && (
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
          )}

          {data.records.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>
                Esta actividad no tiene laborantes asignados.
              </p>
              <p className={styles.emptyText}>
                Asigna laborantes desde{" "}
                <Link
                  href="/convocatorias"
                  className={styles.link}
                  onClick={onLinkClose}
                >
                  Convocatorias
                </Link>{" "}
                para poder registrar su asistencia.
              </p>
            </div>
          ) : (
            <div className={styles.table}>
              {!stacked && (
                <div className={styles.tableHead} aria-hidden="true">
                  <span>Laborante</span>
                  <span>Asistencia</span>
                  <span>Horas</span>
                </div>
              )}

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
                    stacked={stacked}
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
    </>
  );
}

export interface AttendanceFormActionsProps {
  form: UseAttendanceFormResult;
}

/** Mensaje de éxito/error + Cancelar / Guardar cambios. */
export function AttendanceFormActions({ form }: AttendanceFormActionsProps) {
  const { success, saveError, saving, hasChanges, disabled, requestClose, handleSave } =
    form;

  return (
    <div className={styles.footer}>
      <p className={styles.feedback} role="status" aria-live="polite">
        {success ?? saveError ?? ""}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={shared["btn-secondary"]}
          onClick={requestClose}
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
}

export interface AttendanceFormProps {
  /** Actividad cuya asistencia se edita. */
  activityId: string | null;
  /** Datos de encabezado que conoce el caller (título, fechas, estado). */
  activityMeta: AttendanceActivityMeta | null;
  /** Cierra (pliega) el formulario. */
  onClose: () => void;
  /** Reporta si hay borrador sin guardar (para confirmar antes de desmontar). */
  onDirtyChange?: (dirty: boolean) => void;
  /** Se ejecuta después de guardar exitosamente. */
  onSaved?: () => void | Promise<void>;
}

/** Versión embebida: cuerpo + acciones al final, sin `<dialog>`. */
export default function AttendanceForm({
  activityId,
  activityMeta,
  onClose,
  onDirtyChange,
  onSaved,
}: AttendanceFormProps) {
  const form = useAttendanceForm({
    activityId,
    activityMeta,
    onClose,
    onDirtyChange,
    onSaved,
  });

  return (
    <div className={styles.form}>
      <AttendanceFormBody
        form={form}
        activityMeta={activityMeta}
        stacked
        onLinkClose={onClose}
      />
      <AttendanceFormActions form={form} />
    </div>
  );
}
