"use client";

/**
 * Sección "Comentario" del dashboard del laborante.
 *
 * Comentario único del horario del periodo, persistido en el backend:
 * - Sin comentario → textarea + botón "Subir".
 * - Con comentario → texto + "Eliminar" / "Modificar".
 * - Editando → textarea precargado + "Guardar" / "Cancelar".
 * - Eliminar pide confirmación inline antes de llamar al backend.
 *
 * El horario (y por ende el comentario) lo consulta el padre
 * (`LaboranteDashboard` con `useMyAvailability`); aquí solo se muta a través
 * de `onSave`/`onDelete`, que devuelven la promesa de la petición: el estado
 * se actualiza con la respuesta del backend y cualquier fallo se muestra
 * inline sin cerrar el formulario.
 */

import { useState } from "react";
import { CircleHelp } from "lucide-react";

import styles from "./ScheduleComment.module.css";
import shared from "@/styles/shared.module.css";

interface ScheduleCommentProps {
  /** Comentario del horario; `null` cuando aún no existe. */
  comment: string | null;
  /** Guarda el comentario (crear o editar); se rechaza si el backend falla. */
  onSave: (text: string) => Promise<void>;
  /** Elimina el comentario actual; se rechaza si el backend falla. */
  onDelete: () => Promise<void>;
}

const HELP_TEXT =
  "Nota personal sobre tu disponibilidad que los coordinadores verán al momento de invitarte";

/** Límite duro de caracteres del comentario (igual a `ScheduleCommentUpdate.max_length` del backend). */
const MAX_CHARS = 500;

/** Mensaje por defecto si el error no trae texto apto para la UI. */
const FALLBACK_ERROR = "No se pudo procesar tu comentario. Inténtalo nuevamente.";

/** Extrae el mensaje de un error desconocido (siempre hay uno apto para la UI). */
function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR;
}

export default function ScheduleComment({ comment, onSave, onDelete }: ScheduleCommentProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  /** Petición de guardar/crear en curso (deshabilita el formulario). */
  const [saving, setSaving] = useState(false);
  /** Petición de eliminar en curso. */
  const [deleting, setDeleting] = useState(false);
  /** Segundo paso de la eliminación ("¿Seguro?"). */
  const [confirming, setConfirming] = useState(false);
  /** Último fallo del backend; se limpia al volver a intentar. */
  const [error, setError] = useState<string | null>(null);

  const startEdit = () => {
    setDraft(comment ?? "");
    setError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setDraft("");
    setError(null);
    setEditing(false);
  };

  const save = async () => {
    const text = draft.trim();
    if (!text || saving) return;

    setSaving(true);
    setError(null);
    try {
      await onSave(text);
      // Solo se cierra el formulario si el backend aceptó el comentario.
      setDraft("");
      setEditing(false);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (deleting) return;

    setDeleting(true);
    setError(null);
    try {
      await onDelete();
      setConfirming(false);
    } catch (err) {
      setError(messageOf(err));
      // Se mantiene `confirming` para que el usuario pueda reintentar.
    } finally {
      setDeleting(false);
    }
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
            disabled={saving}
          />
          <p
            className={`${styles["schedule-comment__counter"]}${
              draft.length >= MAX_CHARS ? ` ${styles["schedule-comment__counter--limit"]}` : ""
            }`}
          >
            {draft.length} / {MAX_CHARS} caracteres
          </p>

          {error && (
            <p className={styles["schedule-comment__error"]} role="alert">
              {error}
            </p>
          )}

          {editing ? (
            <div className={styles["schedule-comment__actions"]}>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className={`${shared["btn-secondary"]} ${styles["schedule-comment__ghost"]}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || !draft.trim()}
                className={`${shared["btn-primary"]} ${styles["schedule-comment__save"]}`}
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={save}
              disabled={saving || !draft.trim()}
              className={`${shared["btn-primary"]} ${styles["schedule-comment__save"]}`}
            >
              {saving ? "Subiendo…" : "Subir"}
            </button>
          )}
        </>
      ) : (
        <>
          <div className={styles["schedule-comment__card"]}>
            <p className={styles["schedule-comment__text"]}>{comment}</p>
          </div>

          {error && (
            <p className={styles["schedule-comment__error"]} role="alert">
              {error}
            </p>
          )}

          {confirming ? (
            <>
              <p className={styles["schedule-comment__confirm"]}>
                ¿Seguro que quieres eliminar tu comentario? Esta acción no se puede
                deshacer.
              </p>
              <div className={styles["schedule-comment__actions"]}>
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(false);
                    setError(null);
                  }}
                  disabled={deleting}
                  className={`${shared["btn-secondary"]} ${styles["schedule-comment__ghost"]}`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={remove}
                  disabled={deleting}
                  className={`${shared["btn-secondary"]} ${styles["schedule-comment__confirm-delete"]}`}
                >
                  {deleting ? "Eliminando…" : "Sí, eliminar"}
                </button>
              </div>
            </>
          ) : (
            <div className={styles["schedule-comment__actions"]}>
              <button
                type="button"
                onClick={() => {
                  setConfirming(true);
                  setError(null);
                }}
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
          )}
        </>
      )}
    </section>
  );
}
