"use client";

import shared from "@/styles/shared.module.css";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";

import {
  ATTENDANCE_EDITABLE_HOURS_ENABLED,
  ATTENDANCE_OBSERVATIONS_ENABLED,
} from "../../lib/capabilities";
import { formatHours } from "../../lib/attendance";
import type {
  AttendanceDraftValue,
  AttendanceRecord,
  AttendanceStatus,
} from "../../types/attendance";
import AttendanceStatusControl from "../AttendanceStatusControl/AttendanceStatusControl";
import styles from "./AttendanceRow.module.css";

export interface AttendanceRowProps {
  record: AttendanceRecord;
  value: AttendanceDraftValue;
  /** Duración de la actividad; base de las horas al marcar asistencia. */
  durationHours: number;
  disabled?: boolean;
  /** Filas en una columna con etiquetas visibles (contenedor angosto). */
  stacked?: boolean;
  onStatusChange: (status: AttendanceStatus) => void;
  onHoursChange: (hours: number) => void;
  onObservationsChange: (observations: string) => void;
}

const MAX_OBSERVATIONS_LENGTH = 500;

/** Fila de un laborante: datos, estado, horas y (opcional) observaciones. */
export default function AttendanceRow({
  record,
  value,
  durationHours,
  disabled = false,
  stacked = false,
  onStatusChange,
  onHoursChange,
  onObservationsChange,
}: AttendanceRowProps) {
  const fullName = [record.name, record.lastname]
    .filter(Boolean)
    .join(" ");

  const displayHours =
    value.status === "attended"
      ? value.hoursWorked > 0
        ? value.hoursWorked
        : durationHours
      : 0;

  return (
    <div
      className={`${styles.row}${stacked ? ` ${styles["row--stacked"]}` : ""}`}
    >
      {stacked ? (
        <LaboranteIdentity
          email={record.email}
          name={record.name}
          lastname={record.lastname}
        />
      ) : (
        <div className={styles.person}>
          <span className={styles.name}>{fullName}</span>
          <span className={styles.meta}>{record.email}</span>
          {record.rut && <span className={styles.meta}>RUT {record.rut}</span>}
        </div>
      )}

      <div className={styles.field}>
        {!stacked && <span className={styles.label}>Asistencia</span>}
        <AttendanceStatusControl
          value={value.status}
          onChange={onStatusChange}
          disabled={disabled}
          label={`Asistencia de ${fullName}`}
        />
      </div>

      {!stacked && (
        <div className={styles.field}>
          <span className={styles.label}>Horas</span>
          {ATTENDANCE_EDITABLE_HOURS_ENABLED ? (
            <input
              type="number"
              className={`${shared.input} ${styles.hoursInput}`}
              aria-label={`Horas trabajadas de ${fullName}`}
              min={0}
              step={0.25}
              value={displayHours}
              disabled={disabled}
              onChange={(event) => {
                const next = Number(event.target.value);
                onHoursChange(Number.isFinite(next) && next >= 0 ? next : 0);
              }}
            />
          ) : (
            <span className={styles.hours}>{formatHours(displayHours)}</span>
          )}
        </div>
      )}

      {ATTENDANCE_OBSERVATIONS_ENABLED && (
        <div className={styles.field}>
          <span className={styles.label}>Observaciones</span>
          <textarea
            className={`${shared.input} ${shared["input--area"]}`}
            aria-label={`Observaciones de ${fullName}`}
            maxLength={MAX_OBSERVATIONS_LENGTH}
            value={value.observations}
            disabled={disabled}
            onChange={(event) => onObservationsChange(event.target.value)}
          />
        </div>
      )}
    </div>
  );
}
