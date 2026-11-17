"use client";

/**
 * Dropzone de la planilla de horario académico (.xlsx / .xls).
 *
 * Superficie compartida entre el paso-3 del onboarding y el modal de
 * actualización del horario del dashboard: mismo markup y misma UX
 * (input oculto a pantalla completa + drag & drop).
 *
 * La validación (extensión y tamaño) vive en `lib/schedule-file.ts` y se
 * aplica también al arrastrar, porque el drag & drop ignora el `accept`
 * del input. Un archivo rechazado se reporta con `onError` y no llega a
 * `onFile`.
 */

import React from "react";
import { Upload, FileText } from "lucide-react";

import { validateScheduleFile } from "@/modules/student-staff/lib/schedule-file";

import styles from "./ScheduleDropzone.module.css";

interface ScheduleDropzoneProps {
  /** Archivo actualmente elegido; `null` si aún no hay (o fue rechazado). */
  file: File | null;
  /** Archivo nuevo que PASÓ la validación (.xlsx/.xls, ≤10MB). */
  onFile: (file: File) => void;
  /** Archivo rechazado por validación (formato o tamaño); mensaje para la UI. */
  onError: (message: string) => void;
  /** Bloquea la interacción (envío en curso). */
  disabled?: boolean;
}

export default function ScheduleDropzone({
  file,
  onFile,
  onError,
  disabled = false,
}: ScheduleDropzoneProps) {
  const accept = (next: File | null | undefined) => {
    if (!next) return;
    const error = validateScheduleFile(next);
    if (error) onError(error);
    else onFile(next);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    accept(event.dataTransfer.files?.[0]);
  };

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
      className={`${styles["schedule-dropzone"]}${
        disabled ? ` ${styles["schedule-dropzone--disabled"]}` : ""
      }`}
    >
      <input
        type="file"
        accept=".xlsx,.xls"
        className={styles["schedule-dropzone__input"]}
        onChange={(event) => accept(event.target.files?.[0])}
        disabled={disabled}
        aria-label="Planilla de horario (.xlsx o .xls)"
      />
      <div
        className={`${styles["schedule-dropzone__icon"]} ${
          file ? styles["schedule-dropzone__icon--uploaded"] : ""
        }`}
      >
        <Upload size={24} />
      </div>
      {file ? (
        <div className={styles["schedule-dropzone__file"]}>
          <FileText size={18} className={styles["schedule-dropzone__file-icon"]} />
          <span>{file.name}</span>
        </div>
      ) : (
        <>
          <p className={styles["schedule-dropzone__text"]}>
            Arrastra tu archivo aquí o{" "}
            <span className={styles["schedule-dropzone__link"]}>
              búscalo en tu equipo
            </span>
          </p>
          <p className={styles["schedule-dropzone__hint"]}>
            Planilla de horario en .xlsx o .xls, hasta 10MB
          </p>
        </>
      )}
    </div>
  );
}
