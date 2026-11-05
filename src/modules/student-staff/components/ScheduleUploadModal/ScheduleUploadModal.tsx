"use client";

/**
 * Modal de actualización de la planilla de horario (dashboard del laborante).
 *
 * Abre desde el botón "Actualizar" del card `AcademicSchedule`. Reutiliza:
 *  - `Modal` (shell `<dialog>` nativo: focus trap, Escape, backdrop),
 *  - `ScheduleDropzone` (la misma superficie de arrastrar/soltar del
 *    paso-3 del onboarding).
 *
 * Llama a `POST /student-staff/availability/upload`, que reemplaza los
 * bloques del periodo de forma idempotente y **conserva** el comentario
 * (el backend solo lo pisa si recibe `comments`, y aquí no se envía).
 *
 * El contenido vive en un subcomponente que `Modal` desmonta al cerrar:
 * cada apertura arranca con archivo y errores limpios.
 */

import { useId, useState } from "react";

import Modal from "@/components/ui/Modal/Modal";
import ScheduleDropzone from "@/modules/student-staff/components/ScheduleDropzone/ScheduleDropzone";
import { studentStaffApi } from "@/modules/student-staff/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";
import type { AcademicScheduleResponse } from "@/modules/student-staff/types/schedule";

import styles from "./ScheduleUploadModal.module.css";
import shared from "@/styles/shared.module.css";

export interface ScheduleUploadModalProps {
  open: boolean;
  onClose: () => void;
  /** Año académico del horario a reemplazar (periodo vigente del dashboard). */
  year: number;
  /** Semestre académico (1 o 2) del horario a reemplazar. */
  semester: number;
  /** Entrega el horario actualizado (respuesta del backend) al padre. */
  onUploaded: (schedule: AcademicScheduleResponse) => void;
}

interface UploadFormProps {
  /** Id del título, para `aria-labelledby` del diálogo. */
  titleId: string;
  year: number;
  semester: number;
  onClose: () => void;
  onUploaded: (schedule: AcademicScheduleResponse) => void;
}

function UploadForm({ titleId, year, semester, onClose, onUploaded }: UploadFormProps) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file || uploading) return;
    if (!user) {
      setError(SESSION_EXPIRED_MESSAGE);
      return;
    }

    setUploading(true);
    setError(null);
    try {
      // Reemplaza los bloques del periodo y mantiene el comentario actual.
      const updated = await studentStaffApi.uploadAvailability(user, file, year, semester);
      onUploaded(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "No se pudo subir tu horario. Inténtalo nuevamente.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <h2 id={titleId} className={styles["schedule-upload__title"]}>
        Actualizar horario académico
      </h2>
      <p className={styles["schedule-upload__period"]}>
        Periodo {year} · Semestre {semester}
      </p>
      <p className={styles["schedule-upload__hint"]}>
        La nueva planilla reemplaza tus bloques de clase de este periodo. Tu
        comentario se mantiene.
      </p>

      <ScheduleDropzone
        file={file}
        onFile={(next) => {
          setFile(next);
          setError(null);
        }}
        onError={(message) => {
          setFile(null);
          setError(message);
        }}
        disabled={uploading}
      />

      {error && (
        <p className={styles["schedule-upload__error"]} role="alert">
          {error}
        </p>
      )}

      <div className={styles["schedule-upload__footer"]}>
        <button
          type="button"
          onClick={onClose}
          disabled={uploading}
          className={`${shared["btn-secondary"]} ${styles["schedule-upload__cancel"]}`}
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`${shared["btn-primary"]} ${styles["schedule-upload__submit"]}`}
        >
          {uploading ? "Subiendo…" : "Subir horario"}
        </button>
      </div>
    </>
  );
}

export default function ScheduleUploadModal({
  open,
  onClose,
  year,
  semester,
  onUploaded,
}: ScheduleUploadModalProps) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId}>
      <UploadForm
        titleId={titleId}
        onClose={onClose}
        year={year}
        semester={semester}
        onUploaded={onUploaded}
      />
    </Modal>
  );
}
