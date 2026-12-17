"use client";

/**
 * Side sheet con la gestión de postulaciones de una convocatoria.
 *
 * Equivalente en hoja apilada del `CallApplicantsModal`: misma vista (pills,
 * avisos, filas con acciones T2/T3 y footer con «Confirmar selección y
 * cerrar»), pero abierta desde la pestaña «Convocatoria» de `ActivityDetail`
 * sobre el detalle de la actividad (patrón `InviteLaborantesSheet`: «Volver»
 * en la cabecera mientras haya otra hoja debajo).
 *
 * El estado es exactamente el del modal (`useCallApplicants`): la hoja no
 * duplica lógica, solo aporta el shell de `SideSheet`.
 */
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import { useCallApplicants } from "../../hooks/useCallApplicants";
import type { ApplicationCall } from "../../api/application-calls.types";
import CallApplicantsBadge from "../CallApplicantsPanel/CallApplicantsBadge";
import CallApplicantsBody from "../CallApplicantsPanel/CallApplicantsBody";
import CallApplicantsFooter from "../CallApplicantsPanel/CallApplicantsFooter";
import CallApplicantsStats from "../CallApplicantsPanel/CallApplicantsStats";
import styles from "./CallApplicantsSheet.module.css";

export interface CallApplicantsSheetProps {
  /** Convocatoria gestionada; `null` cierra la hoja. */
  call: ApplicationCall | null;
  /** Título de la actividad convocada (subtítulo del panel). */
  activityTitle?: string;
  /** Fecha de la actividad (subtítulo del panel). */
  activityDate?: string;
  /** Tras una mutación individual (T2/T3): refresca el listado del padre. */
  onChanged?: () => void;
  /** Tras confirmar la selección (antes de cerrar). */
  onConfirmedSelection?: () => void;
  onClose: () => void;
}

export default function CallApplicantsSheet({
  call,
  activityTitle,
  activityDate,
  onChanged,
  onConfirmedSelection,
  onClose,
}: CallApplicantsSheetProps) {
  // Apilada sobre el detalle: el cierre de la cabecera es «Volver».
  const { depth } = useSheetStack();

  const state = useCallApplicants({
    call,
    open: call !== null,
    onChanged,
    onConfirmedSelection,
    onClose,
  });

  return (
    <SideSheet
      open={call !== null}
      onClose={onClose}
      focusKey={call ? String(call.idCall) : undefined}
      onBack={depth > 0 ? onClose : undefined}
      footer={
        call ? <CallApplicantsFooter state={state} onClose={onClose} /> : undefined
      }
    >
      {call && (
        <div className={styles.body}>
          <div className={styles.meta}>
            <CallApplicantsBadge isClosed={state.isClosed} />
            <p className={styles.subtitle}>
              Actividad: <strong>{activityTitle ?? "Sin título"}</strong>
              {activityDate && ` • ${activityDate}`}
            </p>
          </div>

          <CallApplicantsStats counts={state.counts} />
          <CallApplicantsBody state={state} />
        </div>
      )}
    </SideSheet>
  );
}
