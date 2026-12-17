"use client";

import { useId } from "react";

import shared from "@/styles/shared.module.css";
import { validateRange } from "@/modules/reports/lib/reports";
import type {
  ReportRange,
  ReportRangePreset,
} from "@/modules/reports/types/report";

import styles from "./RangeFilter.module.css";

interface RangeFilterProps {
  /** Preset activo. */
  preset: ReportRangePreset;
  /** Rango vigente; `null` mientras se inicializa. */
  range: ReportRange | null;
  /** Deshabilita los controles (p. ej. durante la carga inicial). */
  disabled?: boolean;
  /** Se invoca al cambiar el preset del filtro. */
  onPresetChange: (preset: ReportRangePreset) => void;
  /** Se invoca al editar manualmente las fechas de inicio o término. */
  onRangeChange: (range: ReportRange) => void;
}

const PRESET_OPTIONS: { value: ReportRangePreset; label: string }[] = [
  { value: "30d", label: "Últimos 30 días" },
  { value: "60d", label: "Últimos 60 días" },
  { value: "90d", label: "Últimos 90 días" },
  { value: "custom", label: "Rango personalizado" },
];

/**
 * Selector de rango de fechas del informe.
 *
 * Ofrece presets de últimos 30/60/90 días y un rango personalizado con dos
 * `<input type="date">` nativos (mismo datepicker genérico que el resto del
 * proyecto). Editar cualquier fecha cambia el preset a `custom`; el filtro
 * válido lo decide el padre con `validateRange` (span máximo 366 días).
 */
export default function RangeFilter({
  preset,
  range,
  disabled = false,
  onPresetChange,
  onRangeChange,
}: RangeFilterProps) {
  const baseId = useId();
  const presetId = `${baseId}-preset`;
  const startId = `${baseId}-start`;
  const endId = `${baseId}-end`;

  const error = range ? validateRange(range) : null;

  const handleDateChange = (field: "startDate" | "endDate", value: string) => {
    if (!range) return;
    onRangeChange({ ...range, [field]: value });
  };

  return (
    <div className={styles.selector}>
      <div className={styles.controls}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={presetId}>
            Período
          </label>
          <select
            id={presetId}
            className={shared.input}
            value={preset}
            onChange={(event) =>
              onPresetChange(event.target.value as ReportRangePreset)
            }
            disabled={disabled}
            aria-label="Período del informe"
          >
            {PRESET_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className={`${styles.field} ${styles.dateField}`}>
          <label className={styles.label} htmlFor={startId}>
            Desde
          </label>
          <input
            id={startId}
            type="date"
            className={shared.input}
            value={range?.startDate ?? ""}
            max={range?.endDate || undefined}
            onChange={(event) => handleDateChange("startDate", event.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${baseId}-error` : undefined}
          />
        </div>

        <div className={`${styles.field} ${styles.dateField}`}>
          <label className={styles.label} htmlFor={endId}>
            Hasta
          </label>
          <input
            id={endId}
            type="date"
            className={shared.input}
            value={range?.endDate ?? ""}
            min={range?.startDate || undefined}
            onChange={(event) => handleDateChange("endDate", event.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${baseId}-error` : undefined}
          />
        </div>
      </div>

      {error && (
        <p
          id={`${baseId}-error`}
          className={styles.error}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
