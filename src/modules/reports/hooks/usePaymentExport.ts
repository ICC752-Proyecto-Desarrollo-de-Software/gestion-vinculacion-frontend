"use client";

/**
 * Hook de exportación del reporte: CSV generado en el frontend y Excel oficial
 * de Finanzas (`export_type=sbl`) descargado del backend.
 *
 * Mantiene un estado de exportación en curso y un mensaje `aria-live` para dar
 * feedback sin romper la tabla. El CSV queda como alternativa si el Excel falla.
 */

import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";

import { reportsApi } from "../api";
import { downloadBlob, downloadTextFile } from "../lib/export";
import {
  buildPaymentCsv,
  formatPeriodLabel,
  paymentReportFileName,
} from "../lib/reports";
import type { StaffPaymentRow } from "../types/report";

export interface ExportFeedback {
  kind: "success" | "error";
  text: string;
}

export interface UsePaymentExportResult {
  /** Genera y descarga el CSV del reporte visible. */
  exportCsv: () => void;
  /** Pide al backend y descarga el Excel SBL de Finanzas. */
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
  month: number;
  year: number;
}

export function usePaymentExport({
  rows,
  month,
  year,
}: UsePaymentExportOptions): UsePaymentExportResult {
  const { user } = useAuth();

  const [exportingExcel, setExportingExcel] = useState(false);
  const [feedback, setFeedback] = useState<ExportFeedback | null>(null);

  useEffect(() => {
    setFeedback(null);
  }, [month, year]);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      setFeedback({ kind: "error", text: "No hay datos para exportar." });
      return;
    }

    try {
      downloadTextFile(
        buildPaymentCsv(rows),
        paymentReportFileName(month, year),
      );
      setFeedback({
        kind: "success",
        text: `Reporte CSV descargado (${formatPeriodLabel(month, year)}).`,
      });
    } catch (err: unknown) {
      console.error("Error al generar el CSV del reporte:", err);
      setFeedback({
        kind: "error",
        text: "No se pudo generar el archivo CSV. Intenta de nuevo.",
      });
    }
  }, [rows, month, year]);

  const exportExcel = useCallback(async () => {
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

    setExportingExcel(true);
    setFeedback(null);

    try {
      const { blob, filename } = await reportsApi.exportPaymentReport(
        user,
        month,
        year,
        "sbl",
      );
      downloadBlob(blob, filename);
      setFeedback({
        kind: "success",
        text: `Excel de Finanzas descargado (${filename}).`,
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
  }, [rows.length, user, month, year]);

  return {
    exportCsv,
    exportExcel,
    exporting: exportingExcel,
    exportingExcel,
    feedback,
    clearFeedback,
  };
}
