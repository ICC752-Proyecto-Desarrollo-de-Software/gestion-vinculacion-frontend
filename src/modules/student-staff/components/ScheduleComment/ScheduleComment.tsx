"use client";

/**
 * Sección "Comentario" del dashboard del laborante.
 *
 * Un único comentario controlado por el padre (`comment: string | null`):
 * - Sin comentario → textarea + botón "Subir".
 * - Con comentario → texto + "Eliminar" / "Modificar".
 * - Editando → textarea precargado + "Guardar" / "Cancelar".
 *
 * No persiste: el estado vive en `LaboranteDashboard`.
 */

import { useState } from "react";
import { CircleHelp } from "lucide-react";

import styles from "./ScheduleComment.module.css";
import shared from "@/styles/shared.module.css";

interface ScheduleCommentProps {
  /** Comentario único; `null` cuando aún no existe. */
  comment: string | null;
  /** Guarda el comentario (crear o editar). */
  onSave: (text: string) => void;
  /** Elimina el comentario actual. */
  onDelete: () => void;
}

const HELP_TEXT = "Nota personal sobre tu disponibilidad que los coordinadores verán al momento de invitarte";

/** Límite duro de caracteres del comentario. */
const MAX_CHARS = 250;

export default function ScheduleComment({ comment, onSave, onDelete }: ScheduleCommentProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const startEdit = () => {
    setDraft(comment ?? "");
    setEditing(true);
  };

  const cancelEdit = () => {
    setDraft("");
    setEditing(false);
  };

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    onSave(text);
    cancelEdit();
  };

  const showForm = comment === null || editing;

  return (
    <section className={`${shared.card} ${styles["schedule-comment"]}`}>
      <header className={styles["schedule-comment__header"]}>
        <h3 className={styles["schedule-comment__title"]}>Comentario</h3>
        <span
          className={styles["schedule-comment__help"]}
          role="img"
          aria-label={HELP_TEXT}
          data-hint={HELP_TEXT}
        >
          <CircleHelp size={16} aria-hidden="true" />
        </span>
      </header>

      {showForm ? (
        <>
          <textarea
            className={`${shared["input"]} ${styles["schedule-comment__textarea"]}`}
            placeholder="Comenta sobre tu disponibilidad…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Comentario"
            maxLength={MAX_CHARS}
          />
          <p
            className={`${styles["schedule-comment__counter"]}${
              draft.length >= MAX_CHARS ? ` ${styles["schedule-comment__counter--limit"]}` : ""
            }`}
          >
            {draft.length} / {MAX_CHARS} caracteres
          </p>

          {editing ? (
            <div className={styles["schedule-comment__actions"]}>
              <button
                type="button"
                onClick={cancelEdit}
                className={`${shared["btn-secondary"]} ${styles["schedule-comment__ghost"]}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!draft.trim()}
                className={`${shared["btn-primary"]} ${styles["schedule-comment__save"]}`}
              >
                Guardar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={save}
              disabled={!draft.trim()}
              className={`${shared["btn-primary"]} ${styles["schedule-comment__save"]}`}
            >
              Subir
            </button>
          )}
        </>
      ) : (
        <>
          <div className={styles["schedule-comment__card"]}>
            <p className={styles["schedule-comment__text"]}>{comment}</p>
          </div>

          <div className={styles["schedule-comment__actions"]}>
            <button
              type="button"
              onClick={onDelete}
              className={`${shared["btn-secondary"]} ${styles["schedule-comment__delete"]}`}
            >
              Eliminar
            </button>
            <button
              type="button"
              onClick={startEdit}
              className={`${shared["btn-secondary"]} ${styles["schedule-comment__edit"]}`}
            >
              Modificar
            </button>
          </div>
        </>
      )}
    </section>
  );
}
