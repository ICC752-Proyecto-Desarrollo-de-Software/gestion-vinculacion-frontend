"use client";

/**
 * Hook de exportación del reporte: CSV generado en el frontend y planillas
 * Excel oficiales de Finanzas (`export_type=sbl`) descargadas del backend.
 *
 * El CSV cubre el rango visible en una sola pieza. El Excel sigue siendo
 * mensual en el backend, así que se descarga un archivo por cada mes que
 * cruza el rango.
 *
 * Mantiene un estado de exportación en curso y un mensaje `aria-live` para
 * dar feedback sin romper la tabla. El CSV queda como alternativa si el Excel
 * falla.
 */

import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";

import { reportsApi } from "../api";
import { downloadBlob, downloadTextFile } from "../lib/export";
import {
  buildPaymentCsv,
  formatPeriodLabel,
  monthsInRange,
  paymentReportFileName,
  rangeLabel,
} from "../lib/reports";
import type { ReportRange, StaffPaymentRow } from "../types/report";

/** Duración del aviso de éxito de exportación (ms); los errores no se ocultan. */
export const SUCCESS_FEEDBACK_MS = 5000;

export interface ExportFeedback {
  kind: "success" | "error";
  text: string;
}

export interface UsePaymentExportResult {
  /** Genera y descarga el CSV del rango visible. */
  exportCsv: () => void;
  /** Descarga el Excel SBL de Finanzas de cada mes cubierto por el rango. */
  exportExcel: () => Promise<void>;
  /** `true` mientras alguna exportación asíncrona está en curso. */
  exporting: boolean;
  /** `true` mientras el Excel se está generando. */
  exportingExcel: boolean;
  /** Último resultado de exportación, para `aria-live`. */
  feedback: ExportFeedback | null;
  /** Limpia el mensaje de exportación. */
  clearFeedback: () => void;
}

export interface UsePaymentExportOptions {
  rows: readonly StaffPaymentRow[];
  /** Rango vigente; `null` mientras la vista lo inicializa. */
  range: ReportRange | null;
}

export function usePaymentExport({
  rows,
  range,
}: UsePaymentExportOptions): UsePaymentExportResult {
  const { user } = useAuth();

  const [exportingExcel, setExportingExcel] = useState(false);
  const [feedback, setFeedback] = useState<ExportFeedback | null>(null);

  const startDate = range?.startDate ?? null;
  const endDate = range?.endDate ?? null;

  useEffect(() => {
    setFeedback(null);
  }, [startDate, endDate]);

  // El éxito es informativo: se oculta solo. Los errores persisten hasta
  // cambiar de rango o reintentar.
  useEffect(() => {
    if (feedback?.kind !== "success") return;
    const timer = window.setTimeout(
      () => setFeedback(null),
      SUCCESS_FEEDBACK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const exportCsv = useCallback(() => {
    if (!range) {
      setFeedback({
        kind: "error",
        text: "Espera a que se cargue el rango del informe.",
      });
      return;
    }
    if (rows.length === 0) {
      setFeedback({ kind: "error", text: "No hay datos para exportar." });
      return;
    }

    try {
      downloadTextFile(buildPaymentCsv(rows), paymentReportFileName(range));
      setFeedback({
        kind: "success",
        text: `Reporte CSV descargado (${rangeLabel(range)}).`,
      });
    } catch (err: unknown) {
      console.error("Error al generar el CSV del reporte:", err);
      setFeedback({
        kind: "error",
        text: "No se pudo generar el archivo CSV. Intenta de nuevo.",
      });
    }
  }, [rows, range]);

  const exportExcel = useCallback(async () => {
    if (!range) {
      setFeedback({
        kind: "error",
        text: "Espera a que se cargue el rango del informe.",
      });
      return;
    }
    if (rows.length === 0) {
      setFeedback({ kind: "error", text: "No hay datos para exportar." });
      return;
    }
    if (!user) {
      setFeedback({
        kind: "error",
        text: "Tu sesión expiró. Cierra sesión y vuelve a entrar.",
      });
      return;
    }

    const months = monthsInRange(range);
    if (months.length === 0) {
      setFeedback({ kind: "error", text: "El rango seleccionado no es válido." });
      return;
    }

    setExportingExcel(true);
    setFeedback(null);

    try {
      const filenames: string[] = [];
      for (const { month, year } of months) {
        const { blob, filename } = await reportsApi.exportPaymentReport(
          user,
          month,
          year,
          "sbl",
        );
        downloadBlob(blob, filename);
        filenames.push(filename);
      }

      const periodos = months
        .map(({ month, year }) => formatPeriodLabel(month, year))
        .join(", ");
      setFeedback({
        kind: "success",
        text:
          months.length === 1
            ? `Excel de Finanzas descargado (${filenames[0]}).`
            : `Se descargaron ${months.length} planillas de Finanzas (${periodos}).`,
      });
    } catch (err: unknown) {
      console.error("Error al descargar el Excel de Finanzas:", err);
      setFeedback({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudo generar el Excel de Finanzas.",
      });
    } finally {
      setExportingExcel(false);
    }
  }, [rows.length, user, range]);

  return {
    exportCsv,
    exportExcel,
    exporting: exportingExcel,
    exportingExcel,
    feedback,
    clearFeedback,
  };
}
