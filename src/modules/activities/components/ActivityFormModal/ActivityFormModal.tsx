"use client";

import { useEffect, useId, useState } from "react";
import Modal from "@/components/ui/Modal/Modal";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import type { ApplicationCallDraft } from "@/modules/application-calls/api";
import styles from "./ActivityFormModal.module.css";
import { ActivityForm } from "./ActivityForm/ActivityForm";

/** Título del modal según el paso activo de ActivityForm.
 *  Sin `showCallSection` el formulario tiene un solo paso (el 0); con él,
 *  los pasos son: 0 datos, 1 invitaciones, 2 convocatoria. */
const STEP_TITLES = [
  "Nueva Actividad",
  "Invitar laborantes",
  "Convocatoria",
] as const;

/* ------------------------------------------------------------------ *
 *  Modal compartido (native <dialog>: focus trap, Escape and inert    *
 *  background come from the browser). Aquí solo se aporta el título,  *
 *  el contenido del formulario y el aspecto propio de este diálogo.   *
 * ------------------------------------------------------------------ */
export interface ActivityFormModalProps {
  open: boolean;
  onClose: () => void;
  /**
   * Receives a ready-to-use Activity (with a generated id) y, cuando el
   * usuario lo pidió, el borrador con las carreras destinatarias y los
   * `staff_ids` de los laborantes invitados en el paso «Invitar laborantes».
   */
  onSubmit: (
    event: Activity,
    call?: ApplicationCallDraft,
    staffIds?: number[],
  ) => void | Promise<void>;
  /** Pre-fills the date (and time) from a calendar press. Defaults to the next full hour today. */
  slot?: CalendarSlot;
  /** Si viene, el modal abre en modo edición con los campos precargados. */
  activity?: Activity;
  /** Muestra el bloque «Abrir convocatoria» (solo coordinador). */
  showCallSection?: boolean;
}

export default function ActivityFormModal({
  open,
  onClose,
  onSubmit,
  slot,
  activity,
  showCallSection = false,
}: ActivityFormModalProps) {
  const formId = useId();
  const isEditing = Boolean(activity);

  /** Paso activo, reportado por ActivityForm. */
  const [step, setStep] = useState(0);

  // Modal desmonta sus hijos al cerrarse, pero este componente sigue montado:
  // sin este reinicio, la siguiente apertura mostraría el título del último
  // paso visitado en lugar del primero.
  useEffect(() => {
    if (!open) setStep(0);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? "Editar Actividad"
          : (STEP_TITLES[step] ?? STEP_TITLES[0])
      }
      dialogClassName={styles["activity-dialog"]}
    >
      {/* Modal monta los hijos solo mientras está abierto, así que cada apertura
          empieza con un formulario limpio. */}
      <ActivityForm
        id={formId}
        slot={slot}
        activity={activity}
        onSubmit={onSubmit}
        showCallSection={showCallSection}
        onStepChange={setStep}
      />
    </Modal>
  );
}
