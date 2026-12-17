import { Download, FileSpreadsheet } from "lucide-react";

import shared from "@/styles/shared.module.css";
import type { ExportFeedback } from "@/modules/reports/hooks/usePaymentExport";

import styles from "./ExportButton.module.css";

interface ExportButtonProps {
  /** Descarga el CSV generado desde las filas visibles. */
  onExportCsv: () => void;
  /** Solicita y descarga el Excel oficial de Finanzas (`sbl`). */
  onExportExcel: () => void;
  /** Deshabilita ambas acciones (sin datos o carga en curso). */
  disabled?: boolean;
  /** `true` mientras el Excel se está generando. */
  exportingExcel?: boolean;
  /** Resultado de la última exportación, anunciado con `aria-live`. */
  feedback?: ExportFeedback | null;
  /** Descarta el mensaje de feedback visible. */
  onDismiss?: () => void;
}

/**
 * Acciones de exportación del reporte.
 *
 * El CSV es la vía principal y siempre se genera desde el mismo JSON que pinta
 * la tabla; el Excel SBL es la descarga oficial del backend y queda como
 * alternativa secundaria.
 */
export default function ExportButton({
  onExportCsv,
  onExportExcel,
  disabled = false,
  exportingExcel = false,
  feedback = null,
  onDismiss,
}: ExportButtonProps) {
  return (
    <div className={styles.exports}>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${shared["btn-primary"]} ${shared["btn--sm"]}`}
          onClick={onExportCsv}
          disabled={disabled}
        >
          <Download size={16} aria-hidden="true" />
          Descargar reporte (CSV)
        </button>

        <button
          type="button"
          className={`${shared["btn-secondary"]} ${shared["btn--sm"]}`}
          onClick={onExportExcel}
          disabled={disabled || exportingExcel}
          aria-busy={exportingExcel}
        >
          <FileSpreadsheet size={16} aria-hidden="true" />
          {exportingExcel
            ? "Generando…"
            : "Descargar Excel Finanzas (SBL)"}
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`${styles.feedback} ${
            styles[`feedback--${feedback.kind}`] ?? ""
          }`}
        >
          <span>{feedback.text}</span>
          {onDismiss && (
            <button
              type="button"
              className={styles.feedbackClose}
              onClick={onDismiss}
              aria-label="Descartar aviso"
            >
              ×
            </button>
          )}
        </p>
      )}
    </div>
  );
}
