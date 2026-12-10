"use client";

import { ATTENDANCE_STATUS_LABELS } from "../../lib/attendance";
import type { AttendanceStatus } from "../../types/attendance";
import styles from "./AttendanceStatusControl.module.css";

// Orden propio del control (attended → absent → pending); los textos salen
// de la constante compartida.
const OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "attended", label: ATTENDANCE_STATUS_LABELS.attended },
  { value: "absent", label: ATTENDANCE_STATUS_LABELS.absent },
  { value: "pending", label: ATTENDANCE_STATUS_LABELS.pending },
];

export interface AttendanceStatusControlProps {
  value: AttendanceStatus;
  onChange: (value: AttendanceStatus) => void;
  disabled?: boolean;
  /** Nombre accesible del grupo (por defecto "Asistencia"). */
  label?: string;
}

/**
 * Control segmentado de tres estados de asistencia.
 * Usa botones con `aria-pressed` para comunicar el estado actual sin depender
 * de un `<select>` nativo (que sería más lento de operar en lote).
 */
export default function AttendanceStatusControl({
  value,
  onChange,
  disabled = false,
  label = "Asistencia",
}: AttendanceStatusControlProps) {
  return (
    <div className={styles.control} role="group" aria-label={label}>
      {OPTIONS.map((option) => {
        const active = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            className={`${styles.option} ${
              active ? styles[`option--${option.value}`] : ""
            }`}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            disabled={disabled}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
