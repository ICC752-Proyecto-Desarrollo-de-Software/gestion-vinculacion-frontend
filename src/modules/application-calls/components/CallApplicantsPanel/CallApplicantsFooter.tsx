import type { UseCallApplicantsResult } from "../../hooks/useCallApplicants";
import shared from "@/styles/shared.module.css";
import styles from "./CallApplicantsPanel.module.css";

/**
 * Pieza «resumen + acciones» del panel de postulaciones.
 *
 * Se usa como `footer` fijo en ambos shells: dentro de `<footer>` propio en
 * `CallApplicantsModal` y como prop `footer` de `SideSheet` en
 * `CallApplicantsSheet` (ahí el padding/borde lo aporta `Modal`).
 */
export interface CallApplicantsFooterProps {
  state: UseCallApplicantsResult;
  /** Cierra el panel («Cerrar» / cancelar). */
  onClose: () => void;
}

export default function CallApplicantsFooter({
  state,
  onClose,
}: CallApplicantsFooterProps) {
  const {
    isClosed,
    counts,
    selectedIds,
    submitting,
    loading,
    handleConfirmSelection,
  } = state;

  return (
    <div className={styles.footer}>
      <div className={styles["footer-summary"]}>
        {!isClosed ? (
          <span>
            <strong>{selectedIds.size}</strong> postulante(s) seleccionado(s)
          </span>
        ) : (
          <span>
            Convocatoria cerrada (
            <strong>{counts.seleccionada}</strong> seleccionados,{" "}
            <strong>{counts.en_espera}</strong> en lista de espera)
          </span>
        )}
      </div>

      <div className={styles["footer-actions"]}>
        <button
          type="button"
          className={shared["btn-secondary"]}
          onClick={onClose}
          disabled={submitting}
        >
          Cerrar
        </button>
        {!isClosed && (
          <button
            type="button"
            className={shared["btn-primary"]}
            onClick={() => void handleConfirmSelection()}
            disabled={submitting || loading}
          >
            {submitting ? "Confirmando..." : "Confirmar selección y cerrar"}
          </button>
        )}
      </div>
    </div>
  );
}
