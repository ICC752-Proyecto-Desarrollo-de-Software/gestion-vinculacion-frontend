import { useState, type ReactNode } from "react";
import { MessageCircleMore, X } from "lucide-react";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./LaboranteList.module.css";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";

export interface LaboranteListProps {
  loading: boolean;
  /** Error al cargar la lista (mensaje a mostrar en lugar del estado vacío). */
  error?: string | null;
  filtered: StaffProfileResponse[];
  /**
   * `true` (default): filas seleccionables (flujo de invitación).
   * `false`: filas estáticas de solo lectura — sin toggle, sin `aria-pressed`
   * y sin cursor de puntero (`onToggleLaborante`/`selected` se ignoran).
   */
  selectable?: boolean;
  selected?: string[];
  onToggleLaborante?: (email: string, checked: boolean) => void;
  /** Badge "Ocupado" por fila: solo se pinta si se entrega y devuelve `true`. */
  onIsBusy?: (laborante: StaffProfileResponse) => boolean;
  onGetComment?: (laborante: StaffProfileResponse) => string | null;
  /**
   * Slot de metadatos por fila (derecha): carrera/facultad, matrícula, etc.
   * Devuelve `null`/vacío para no pintar nada.
   */
  renderMeta?: (laborante: StaffProfileResponse) => ReactNode;
  laborantesLength?: number;
  /** Mensaje alternativo para la lista vacía (p. ej. "…ya están invitados"). */
  emptyMessage?: string | null;
  ariaLabel?: string;
}



function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

export function LaboranteList({
  loading,
  error,
  filtered,
  selectable = true,
  selected = [],
  onToggleLaborante,
  onIsBusy,
  onGetComment,
  renderMeta,
  laborantesLength,
  emptyMessage,
  ariaLabel = "Laborantes disponibles",
}: LaboranteListProps) {
  const [openCommentId, setOpenCommentId] = useState<string | null>(null);

  return (
    <div className={styles.list} role="group" aria-label={ariaLabel}>
      {loading && <p className={styles.hint}>Cargando laborantes…</p>}

      {!loading && error && (
        <p className={styles.hint} role="alert">
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className={styles.hint}>
          {emptyMessage ??
            (laborantesLength === 0
              ? "No hay laborantes aprobados disponibles."
              : "Ningún laborante coincide con la búsqueda o los filtros seleccionados.")}
        </p>
      )}

      {!loading &&
        filtered.map((laborante) => {
          const comment = onGetComment?.(laborante) ?? null;
          const hasComment = Boolean(comment && comment.trim());
          const commentKey = String(laborante.id_staff ?? laborante.user_email);
          const isSelected = selected.includes(laborante.user_email);
          const busy = onIsBusy?.(laborante) ?? false;
          const meta = renderMeta?.(laborante) ?? null;

          // El comentario se despliega en línea (en el flujo del dropdown):
          // un popover absoluto quedaba recortado por el `overflow` del panel
          // y era invisible con un solo laborante en la lista.
          const commentPanel =
            hasComment && openCommentId === commentKey ? (
              <div className={styles.commentPanel} role="dialog" aria-live="polite">
                <div className={styles.commentHeader}>
                  <span>Comentario</span>
                  <button
                    type="button"
                    className={styles.commentClose}
                    aria-label="Cerrar comentario"
                    onClick={() => setOpenCommentId(null)}
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className={styles.commentText}>{comment}</p>
              </div>
            ) : null;

          const identity = (
            <LaboranteIdentity
              email={laborante.user_email}
              name={laborante.user_name}
              lastname={laborante.user_lastname}
              badge={busy ? <span className={styles.inv__busyTag}>Ocupado</span> : null}
            />
          );

          // El identity vive en un <button> solo en modo selección: no se
          // pueden anidar botones y el botón de comentario queda al lado.
          const rowControl = selectable ? (
            <button
              type="button"
              className={styles.item}
              aria-pressed={isSelected}
              onClick={() => onToggleLaborante?.(laborante.user_email, !isSelected)}
            >
              {identity}
            </button>
          ) : (
            <div className={`${styles.item} ${styles["item--static"]}`}>
              {identity}
            </div>
          );

          return (
            <div key={laborante.user_email} className={styles.row}>
              <div className={styles.itemWrapper}>
                {rowControl}

                {hasComment && (
                  <button
                    type="button"
                    className={styles.commentButton}
                    aria-label={`Ver comentario de ${displayName(laborante)}`}
                    aria-expanded={openCommentId === commentKey}
                    title="Ver comentario de disponibilidad"
                    onClick={() => setOpenCommentId((prev) => (prev === commentKey ? null : commentKey))}
                  >
                    <MessageCircleMore size={20} />
                  </button>
                )}

                {meta && <span className={styles.meta}>{meta}</span>}
              </div>

              {commentPanel}
            </div>
          );
        })}
    </div>
  );
}
