"use client";

/**
 * Sección "Comentario" del dashboard del laborante.
 *
 * Comentario único del horario del periodo, persistido en el backend:
 * - Sin comentario → descripción + botón "Añadir comentario".
 * - Creando → textarea vacío + "Cancelar" / "Subir".
 * - Con comentario → tarjeta con el texto + iconos de editar y eliminar en la cabecera.
 * - Editando → textarea precargado + "Cancelar" / "Guardar".
 * - Eliminar pide confirmación inline antes de llamar al backend.
 *
 * El horario (y por ende el comentario) lo consulta el padre
 * (`LaboranteDashboard` con `useMyAvailability`); aquí solo se muta a través
 * de `onSave`/`onDelete`, que devuelven la promesa de la petición: el estado
 * se actualiza con la respuesta del backend y cualquier fallo se muestra
 * inline sin cerrar el formulario.
 */

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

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

const EMPTY_DESCRIPTION =
  "Añade una nota personal sobre tu disponibilidad para que los coordinadores la consideren.";

/** Límite duro de caracteres del comentario (igual a `ScheduleCommentUpdate.max_length` del backend). */
const MAX_CHARS = 500;

/** Mensaje por defecto si el error no trae texto apto para la UI. */
const FALLBACK_ERROR = "No se pudo procesar tu comentario. Inténtalo nuevamente.";

/** Extrae el mensaje de un error desconocido (siempre hay uno apto para la UI). */
function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR;
}

export default function ScheduleComment({ comment, onSave, onDelete }: ScheduleCommentProps) {
  /** Controla si el formulario de creación o edición está abierto. */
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

  const isCreating = comment === null;

  const startEditing = () => {
    setDraft(comment ?? "");
    setConfirming(false);
    setError(null);
    setEditing(true);
  };

  const cancelEditing = () => {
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

  const showHeaderActions = comment !== null && !editing;

  return (
    <section className={`${shared.card} ${styles["schedule-comment"]}`}>
      <header className={styles["schedule-comment__header"]}>
        <div className={styles["schedule-comment__header-main"]}>
          <h3 className={styles["schedule-comment__title"]}>Comentario</h3>
        </div>

        {showHeaderActions && (
          <div className={styles["schedule-comment__header-actions"]}>
            <button
              type="button"
              onClick={startEditing}
              disabled={deleting}
              aria-label="Modificar comentario"
              title="Modificar comentario"
              className={styles["schedule-comment__icon-btn"]}
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(true);
                setError(null);
              }}
              disabled={deleting}
              aria-label="Eliminar comentario"
              title="Eliminar comentario"
              className={`${styles["schedule-comment__icon-btn"]} ${styles["schedule-comment__icon-btn--danger"]}`}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {editing ? (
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

          <div className={styles["schedule-comment__actions"]}>
            <button
              type="button"
              onClick={cancelEditing}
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
              {isCreating
                ? saving
                  ? "Subiendo…"
                  : "Subir"
                : saving
                  ? "Guardando…"
                  : "Guardar"}
            </button>
          </div>
        </>
      ) : comment === null ? (
        <>
          <p className={styles["schedule-comment__description"]}>{EMPTY_DESCRIPTION}</p>
          <button
            type="button"
            onClick={startEditing}
            className={`${shared["btn-secondary"]} ${styles["schedule-comment__add"]}`}
          >
            <Plus size={16} aria-hidden="true" />
            Añadir comentario
          </button>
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

          {confirming && (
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
                  className={shared["btn-danger"]}
                >
                  {deleting ? "Eliminando…" : "Sí, eliminar"}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
