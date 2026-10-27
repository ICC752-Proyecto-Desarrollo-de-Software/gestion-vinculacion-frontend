"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import DegreeMultiselect from "../DegreeMultiselect/DegreeMultiselect";
import styles from "./ConvocatoriaFormModal.module.css";

export interface ConvocatoriaFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Actividad ya creada sobre la que se abre la convocatoria. */
  activity: { id: string; title: string } | null;
  /** Crea la convocatoria en el backend y refresca el listado. Debe lanzar si falla. */
  onSubmit: (degreeIds: number[] | null) => Promise<void>;
}

/**
 * Modal para abrir una convocatoria sobre una actividad ya creada
 * (nativo `<dialog>`: focus trap, Escape e inert los aporta el navegador).
 * El fieldset de carreras es el mismo que usa el formulario de actividad.
 */
export default function ConvocatoriaFormModal({
  open,
  onClose,
  activity,
  onSubmit,
}: ConvocatoriaFormModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [degreeIds, setDegreeIds] = useState<number[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Cada apertura parte limpio (aunque cambie de actividad con el modal abierto).
  useEffect(() => {
    if (!open) return;
    setDegreeIds(null);
    setError(null);
    setSubmitting(false);
  }, [open, activity?.id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    if (degreeIds !== null && degreeIds.length === 0) {
      setError("Selecciona al menos una carrera o marca «Todas las carreras».");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(degreeIds);
      onClose();
    } catch (err: unknown) {
      console.error("Error al abrir la convocatoria:", err);
      setError(err instanceof Error ? err.message : "No se pudo abrir la convocatoria.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles["call-dialog"]}
      aria-labelledby={titleId}
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && activity && (
        <form className={styles["call-dialog__form"]} onSubmit={handleSubmit}>
          <header className={styles["call-dialog__head"]}>
            <div>
              <h2 id={titleId} className={styles["call-dialog__title"]}>
                Abrir convocatoria
              </h2>
              <p className={styles["call-dialog__activity"]}>{activity.title}</p>
            </div>
            <button
              type="button"
              className={styles["call-dialog__close"]}
              onClick={onClose}
              aria-label="Cerrar"
            >
              ×
            </button>
          </header>

          <p className={styles["call-dialog__hint"]}>
            Los laborantes habilitados podrán solicitar participar en la actividad
            mientras la convocatoria esté abierta.
          </p>

          <DegreeMultiselect
            value={degreeIds}
            onChange={setDegreeIds}
            disabled={submitting}
          />

          {error && (
            <p role="alert" className={styles["call-dialog__error"]}>
              {error}
            </p>
          )}

          <footer className={styles["call-dialog__actions"]}>
            <button
              type="button"
              className={styles["call-btn"]}
              onClick={onClose}
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              data-autofocus
              className={`${styles["call-btn"]} ${styles["call-btn--primary"]}`}
              disabled={submitting}
            >
              {submitting ? "Abriendo…" : "Abrir convocatoria"}
            </button>
          </footer>
        </form>
      )}
    </dialog>
  );
}
