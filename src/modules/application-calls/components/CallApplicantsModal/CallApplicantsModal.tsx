"use client";

/**
 * Modal de gestión de postulaciones de una convocatoria («Convocatorias e
 * Invitaciones»).
 *
 * Es solo el shell (`<dialog>` + cabecera): el estado y las acciones viven
 * en `useCallApplicants` y el contenido en las piezas de `CallApplicantsPanel`
 * (`Stats`, `Body`, `Footer`), compartidas con `CallApplicantsSheet` (la
 * misma vista abierta como side sheet desde la pestaña «Convocatoria» de
 * `ActivityDetail`).
 */
import { useEffect, useId, useRef } from "react";

import { useCallApplicants } from "../../hooks/useCallApplicants";
import type { ApplicationCall } from "../../api/application-calls.types";
import CallApplicantsBadge from "../CallApplicantsPanel/CallApplicantsBadge";
import CallApplicantsBody from "../CallApplicantsPanel/CallApplicantsBody";
import CallApplicantsFooter from "../CallApplicantsPanel/CallApplicantsFooter";
import CallApplicantsStats from "../CallApplicantsPanel/CallApplicantsStats";
import styles from "./CallApplicantsModal.module.css";

export interface CallApplicantsModalProps {
  open: boolean;
  onClose: () => void;
  call: ApplicationCall | null;
  activityTitle?: string;
  activityDate?: string;
  /** Tras una mutación individual (T2/T3): refresca el listado del padre. */
  onChanged?: () => void;
  onConfirmedSelection?: () => void;
}

export default function CallApplicantsModal({
  open,
  onClose,
  call,
  activityTitle,
  activityDate,
  onChanged,
  onConfirmedSelection,
}: CallApplicantsModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const state = useCallApplicants({
    call,
    open,
    onChanged,
    onConfirmedSelection,
    onClose,
  });
  const { isClosed, counts } = state;

  // Control nativo de <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!call) return null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.dialog__inner}>
        {/* Header */}
        <header className={styles.dialog__header}>
          <div className={styles["dialog__header-info"]}>
            <div className={styles["dialog__title-row"]}>
              <h2 id={titleId} className={styles.dialog__title}>
                Postulaciones de la Convocatoria
              </h2>
              <CallApplicantsBadge isClosed={isClosed} />
            </div>
            <p className={styles.dialog__subtitle}>
              Actividad: <strong>{activityTitle ?? "Sin título"}</strong>
              {activityDate && ` • ${activityDate}`}
            </p>
          </div>
          <button
            type="button"
            className={styles.dialog__close}
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            ×
          </button>
        </header>

        {/* Stats bar */}
        <div className={styles.dialog__stats}>
          <CallApplicantsStats counts={counts} />
        </div>

        {/* Body */}
        <div className={styles.dialog__body}>
          <CallApplicantsBody state={state} />
        </div>

        {/* Footer */}
        <footer className={styles.dialog__footer}>
          <CallApplicantsFooter state={state} onClose={onClose} />
        </footer>
      </div>
    </dialog>
  );
}
