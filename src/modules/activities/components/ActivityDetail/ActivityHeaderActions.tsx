"use client";

/**
 * Iconos de editar/eliminar de la ficha de actividad.
 *
 * Se portalan al slot de la cabecera del side sheet (`useModalHeaderSlot`,
 * al lado del ×): el estado y los handlers viven en `ActivityDetail`, aquí
 * solo cambian de sitio en el DOM. Se ocultan mientras dura la edición
 * inline (el body muestra el formulario, no la cabecera con acciones).
 */
import { createPortal } from "react-dom";
import { Pencil, Trash2 } from "lucide-react";

import styles from "./ActivityDetail.module.css";

interface ActivityHeaderActionsProps {
  /** Slot de la cabecera del sheet; `null` aún no montado. */
  headerSlot: HTMLElement | null;
  editing: boolean;
  editable: boolean;
  deletable: boolean;
  deleting: boolean;
  /** Pide confirmación si hay asistencia sin guardar y entra en edición. */
  onEdit: () => void;
  onDelete: () => void;
}

export default function ActivityHeaderActions({
  headerSlot,
  editing,
  editable,
  deletable,
  deleting,
  onEdit,
  onDelete,
}: ActivityHeaderActionsProps) {
  if (!headerSlot || editing || (!editable && !deletable)) return null;

  return createPortal(
    <div className={styles["header-actions"]}>
      {editable && (
        <button
          type="button"
          className={styles["header-actions__btn"]}
          onClick={onEdit}
          aria-label="Editar actividad"
          title="Editar actividad"
        >
          <Pencil size={18} aria-hidden="true" />
        </button>
      )}
      {deletable && (
        <button
          type="button"
          className={`${styles["header-actions__btn"]} ${styles["header-actions__btn--danger"]}`}
          onClick={onDelete}
          disabled={deleting}
          aria-label="Eliminar actividad"
          title="Eliminar actividad"
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      )}
    </div>,
    headerSlot,
  );
}
