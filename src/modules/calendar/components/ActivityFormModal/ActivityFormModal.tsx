"use client";

import { useId } from "react";
import Modal from "@/components/ui/Modal/Modal";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import type { ApplicationCallDraft } from "@/modules/application-calls/api";
import styles from "./ActivityFormModal.module.css";
import shared from "@/styles/shared.module.css";
import { ActivityForm } from "./ActivityForm/ActivityForm";

/* ------------------------------------------------------------------ *
 *  Modal compartido (native <dialog>: focus trap, Escape and inert    *
 *  background come from the browser). Aquí solo se aporta el título,  *
 *  el botón «Guardar» del footer y el aspecto propio de este diálogo. *
 * ------------------------------------------------------------------ */
export interface ActivityFormModalProps {
  open: boolean;
  onClose: () => void;
  /**
   * Receives a ready-to-use Activity (with a generated id) and, cuando el
   * usuario pidió convocatoria, el borrador con las carreras destinatarias.
   */
  onSubmit: (event: Activity, call?: ApplicationCallDraft) => void;
  /** Pre-fills the date (and time) from a calendar press. Defaults to the next full hour today. */
  slot?: CalendarSlot;
  /** Muestra el bloque «Abrir convocatoria» (solo coordinador). */
  showCallSection?: boolean;
}

export default function ActivityFormModal({
  open,
  onClose,
  onSubmit,
  slot,
  showCallSection = false,
}: ActivityFormModalProps) {
  // El <form> vive en el body con scroll, pero «Guardar» está en el footer fijo
  // (fuera del <form>): se enlazan con el atributo `form`.
  const formId = useId();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva Actividad"
      dialogClassName={styles["activity-dialog"]}
      footer={
        <div className={styles["activity-dialog__actions"]}>
          <button
            type="submit"
            form={formId}
            className={`${shared["btn-primary"]} ${styles["activity-dialog__btn"]}`}
          >
            Guardar
          </button>
        </div>
      }
    >
      {/* Modal monta los hijos solo mientras está abierto, así que cada apertura
          empieza con un formulario limpio. */}
      <ActivityForm
        id={formId}
        slot={slot}
        onSubmit={onSubmit}
        showCallSection={showCallSection}
      />
    </Modal>
  );
}
