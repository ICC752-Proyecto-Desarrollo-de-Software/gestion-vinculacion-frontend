"use client";

import { useMemo, useState } from "react";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import { usePaymentExport } from "@/modules/reports/hooks/usePaymentExport";
import { usePaymentReport } from "@/modules/reports/hooks/usePaymentReport";
import { useStaffDirectory } from "@/modules/reports/hooks/useStaffDirectory";
import {
  currentPeriod,
  withRuts,
} from "@/modules/reports/lib/reports";
import type { ReportPeriod } from "@/modules/reports/types/report";

import ExportButton from "../ExportButton/ExportButton";
import PaymentReportTable from "../PaymentReportTable/PaymentReportTable";
import PeriodSelector from "../PeriodSelector/PeriodSelector";
import ReportSummary from "../ReportSummary/ReportSummary";
import styles from "./InformesView.module.css";

/**
 * Vista de Informes y Liquidación de Pagos del coordinador (ruta `/informes`).
 *
 * Orquesta el reporte del periodo, el directorio de laborantes para el RUT y
 * las exportaciones. El backend es la fuente de verdad de horas y montos.
 */
export default function InformesView() {
  const [period, setPeriod] = useState<ReportPeriod>(() => currentPeriod());

  const { report, loading, error, refresh } = usePaymentReport(
    period.month,
    period.year,
  );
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
  } = usePaymentExport({
    rows,
    month: period.month,
    year: period.year,
  });

  const exportDisabled = loading || Boolean(error) || rows.length === 0;

  const handlePeriodChange = (month: number, year: number) => {
    setPeriod({ month, year });
  };

  return (
    <div className={styles.view}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Informes y Liquidación de Pagos</h1>
        </div>

        <PeriodSelector
          month={period.month}
          year={period.year}
          onChange={handlePeriodChange}
        />
      </header>

      {directoryError && (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>
            {directoryError} El reporte sigue disponible; las filas sin RUT
            muestran “—”.
          </p>
          <button
            type="button"
            className={styles.noticeAction}
            onClick={() => void refreshDirectory()}
          >
            Reintentar RUT
          </button>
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
          <ReportSummary
            loading={loading}
            totalStaff={report?.totalStaff ?? 0}
            totalHours={report?.totalHours ?? 0}
            totalPaymentClp={report?.totalPaymentClp ?? 0}
          />
          
          <div className={styles.toolbar}>
            <ExportButton
              onExportCsv={exportCsv}
              onExportExcel={() => void exportExcel()}
              disabled={exportDisabled || exporting}
              exportingExcel={exportingExcel}
              feedback={feedback?.kind === "error" ? feedback : null}
            />
          </div>

          <PaymentReportTable loading={loading} rows={rows} />

          {feedback?.kind === "success" && (
            <div
              className={styles.successNotice}
              role="status"
              aria-live="polite"
            >
              <span className={styles.successText}>{feedback.text}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
