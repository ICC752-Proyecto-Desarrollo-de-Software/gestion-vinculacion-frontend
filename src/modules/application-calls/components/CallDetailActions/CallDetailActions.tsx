import type { ApplicationCall } from "../../api/application-calls.types";
import { totalApplications } from "../../api";
import styles from "./CallDetailActions.module.css";
import shared from "@/styles/shared.module.css";

/**
 * Acciones de convocatoria en el detalle de un evento del calendario
 * (zona `actions` de `CalendarDetailsModal`).
 *
 *  - Sin convocatoria → botón «Abrir convocatoria» (coordinador).
 *  - Con convocatoria → badge «Convocatoria: abierta/cerrada» + total de
 *    postulaciones; sin botón de crear (el backend responde 409 igual).
 */
export interface CallDetailActionsProps {
  /** Convocatoria de la actividad, si ya tiene (`undefined` = no tiene). */
  call?: ApplicationCall;
  /**
   * Abre el formulario de creación. Opcional: en `ActivityDetail` la
   * creación vive en un `CallForm` inline y este componente se usa solo
   * para el badge de convocatoria existente.
   */
  onOpen?: () => void;
  /** `true` mientras se envía la creación. */
  opening?: boolean;
}

export default function CallDetailActions({ call, onOpen, opening }: CallDetailActionsProps) {
  if (call) {
    const total = totalApplications(call.counts);
    const isOpen = call.callStatus === "abierta";
    const breakdown = [
      `aceptadas: ${call.counts.aceptada}`,
      `rechazadas: ${call.counts.rechazada}`,
      `seleccionadas: ${call.counts.seleccionada}`,
      `en espera: ${call.counts.en_espera}`,
    ].join(" · ");

    return (
      <div className={styles.actions} title={breakdown}>
        <span
          className={`${styles.actions__status} ${
            isOpen ? styles["actions__status--open"] : styles["actions__status--closed"]
          }`}
        >
          <span className={styles.actions__dot} aria-hidden="true" />
          Convocatoria: {call.callStatus}
        </span>
        <span className={styles.actions__count}>
          {total} {total === 1 ? "postulación" : "postulaciones"}
        </span>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={shared["btn-secondary"]}
        onClick={onOpen}
        disabled={opening}
      >
        {opening ? "Abriendo…" : "Abrir convocatoria"}
      </button>
    </div>
  );
}
