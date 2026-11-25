"use client";

import { useEffect, useMemo, useState } from "react";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import { usePaymentExport } from "@/modules/reports/hooks/usePaymentExport";
import { usePaymentReport } from "@/modules/reports/hooks/usePaymentReport";
import { useStaffDirectory } from "@/modules/reports/hooks/useStaffDirectory";
import { presetRange, withRuts } from "@/modules/reports/lib/reports";
import type {
  ReportRange,
  ReportRangePreset,
} from "@/modules/reports/types/report";

import ExportButton from "../ExportButton/ExportButton";
import PaymentReportTable from "../PaymentReportTable/PaymentReportTable";
import RangeFilter from "../RangeFilter/RangeFilter";
import ReportSummary from "../ReportSummary/ReportSummary";
import styles from "./InformesView.module.css";
import shared from "@/styles/shared.module.css";

const PRESET_DAYS: Record<Exclude<ReportRangePreset, "custom">, 30 | 60 | 90> = {
  "30d": 30,
  "60d": 60,
  "90d": 90,
};

/**
 * Vista de Informes y Liquidación de Pagos del coordinador (ruta `/informes`).
 *
 * Orquesta el filtro de rango de fechas (presets de 30/60/90 días o rango
 * personalizado), el reporte, el directorio de laborantes para el RUT y las
 * exportaciones. El backend es la fuente de verdad de horas y montos.
 */
export default function InformesView() {
  const [preset, setPreset] = useState<ReportRangePreset>("30d");
  const [range, setRange] = useState<ReportRange | null>(null);

  // El rango por defecto se resuelve en el cliente para no diferir del HTML
  // del servidor (la fecha "hoy" puede cambiar entre render y hydratación).
  useEffect(() => {
    setRange(presetRange(30));
  }, []);

  const { report, loading, error, refresh } = usePaymentReport(range);
  const {
    ruts,
    error: directoryError,
    refresh: refreshDirectory,
  } = useStaffDirectory();

  const rows = useMemo(
    () => (report ? withRuts(report, ruts).items : []),
    [report, ruts],
  );

  const {
    exportCsv,
    exportExcel,
    exporting,
    exportingExcel,
    feedback,
    clearFeedback,
  } = usePaymentExport({
    rows,
    range,
  });

  // Cierre manual del aviso del directorio; una falla nueva (texto distinto)
  // vuelve a mostrarlo.
  const [dismissedDirectoryError, setDismissedDirectoryError] = useState<
    string | null
  >(null);

  const exportDisabled = loading || Boolean(error) || rows.length === 0;

  const handlePresetChange = (next: ReportRangePreset) => {
    setPreset(next);
    if (next === "custom") return;
    setRange(presetRange(PRESET_DAYS[next]));
  };

  const handleRangeChange = (next: ReportRange) => {
    setPreset("custom");
    setRange(next);
  };

  return (
    <div className={styles.view}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Informes y Liquidación de Pagos</h1>
        </div>

        <RangeFilter
          preset={preset}
          range={range}
          onPresetChange={handlePresetChange}
          onRangeChange={handleRangeChange}
        />
      </header>

      {directoryError && directoryError !== dismissedDirectoryError && (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>
            {directoryError} El reporte sigue disponible; las filas sin RUT
            muestran “—”.
          </p>
          <div className={styles.noticeActions}>
            <button
              type="button"
              className={styles.noticeAction}
              onClick={() => void refreshDirectory()}
            >
              Reintentar RUT
            </button>
            <button
              type="button"
              className={styles.noticeClose}
              onClick={() => setDismissedDirectoryError(directoryError)}
              aria-label="Descartar aviso"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {error ? (
        <ErrorState
          title="No se pudo cargar el informe"
          message={error}
          onRetry={() => void refresh()}
        />
      ) : (
        <>
          <div className={styles.contentGrid}>
            <div className={styles.mainContent}>
              <ReportSummary
                loading={loading}
                totalStaff={report?.totalStaff ?? 0}
                totalHours={report?.totalHours ?? 0}
                totalPaymentClp={report?.totalPaymentClp ?? 0}
              />

              <PaymentReportTable loading={loading} rows={rows} />
            </div>

            <aside className={styles.sidebar} aria-label="Acciones del informe">
              <section className={`${shared.card} ${styles.downloadCard}`}>
                <h2 className={styles.sidebarTitle}>Descargas</h2>
                <ExportButton
                  onExportCsv={exportCsv}
                  onExportExcel={() => void exportExcel()}
                  disabled={exportDisabled || exporting}
                  exportingExcel={exportingExcel}
                  feedback={feedback?.kind === "error" ? feedback : null}
                  onDismiss={clearFeedback}
                />
              </section>
            </aside>
          </div>

          {feedback?.kind === "success" && (
            <div
              className={styles.successNotice}
              role="status"
              aria-live="polite"
            >
              <span className={styles.successText}>{feedback.text}</span>
              <button
                type="button"
                className={styles.successClose}
                onClick={clearFeedback}
                aria-label="Descartar aviso"
              >
                ×
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
