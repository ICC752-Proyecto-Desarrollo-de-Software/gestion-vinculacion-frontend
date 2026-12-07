"use client";

import Modal from "@/components/ui/Modal/Modal";
import { formatActivityDate } from "@/modules/activities/lib/date";

import { useAttendanceForm } from "../../hooks/useAttendanceForm";
import type { AttendanceActivityMeta } from "../../types/attendance";
import {
  AttendanceFormActions,
  AttendanceFormBody,
} from "../AttendanceForm/AttendanceForm";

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
 * Es solo el shell `<dialog>`: la lógica vive en `useAttendanceForm` y el
 * contenido en `AttendanceFormBody` / `AttendanceFormActions`, compartidos con
 * la versión embebida en el detalle de actividad. Se monta una sola vez en el
 * layout del dashboard (ver `AttendanceProvider`).
 */
export default function AttendanceModal({
  open,
  activityId,
  activityMeta,
  onClose,
}: AttendanceModalProps) {
  const form = useAttendanceForm({ activityId, activityMeta, onClose });

  const subtitle =
    activityMeta?.title ?? (activityId ? `Actividad ${activityId}` : undefined);
  const dateLabel = activityMeta?.start
    ? formatActivityDate(activityMeta.start)
    : undefined;

  return (
    <Modal
      open={open}
      onClose={form.requestClose}
      title={
        <span className={styles.title}>
          Registrar asistencia
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          {dateLabel && <span className={styles.subtitle}>{dateLabel}</span>}
        </span>
      }
      footer={<AttendanceFormActions form={form} />}
      closeLabel="Cerrar registro de asistencia"
      focusKey={activityId ?? undefined}
      dialogClassName={styles.dialog}
    >
      <AttendanceFormBody form={form} activityMeta={activityMeta} />
    </Modal>
  );
}
