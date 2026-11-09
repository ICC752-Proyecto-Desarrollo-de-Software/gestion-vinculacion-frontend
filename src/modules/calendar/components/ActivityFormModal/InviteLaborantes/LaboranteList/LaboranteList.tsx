import { useState } from "react";
import { MessageSquareText, X } from "lucide-react";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./LaboranteList.module.css";

export interface LaboranteListProps {
  loading: boolean;
  /** Error al cargar la lista (mensaje a mostrar en lugar del estado vacío). */
  error?: string | null;
  filtered: StaffProfileResponse[];
  selected: string[];
  onToggleLaborante: (email: string, checked: boolean) => void;
  onIsBusy: (laborante: StaffProfileResponse) => boolean;
  onGetComment?: (laborante: StaffProfileResponse) => string | null;
  laborantesLength: number;
}

function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

export function LaboranteList({
  loading,
  error,
  filtered,
  selected,
  onToggleLaborante,
  onIsBusy,
  onGetComment,
  laborantesLength,
}: LaboranteListProps) {
  const [openCommentId, setOpenCommentId] = useState<string | null>(null);

  return (
    <div className={styles.list} role="group" aria-label="Laborantes disponibles">
      {loading && <p className={styles.hint}>Cargando laborantes…</p>}

      {!loading && error && (
        <p className={styles.hint} role="alert">
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className={styles.hint}>
          {laborantesLength === 0
            ? "No hay laborantes aprobados disponibles."
            : "Ningún laborante coincide con la búsqueda o los filtros seleccionados."}
        </p>
      )}

      {!loading &&
        filtered.map((laborante) => {
          const comment = onGetComment?.(laborante) ?? null;
          const hasComment = Boolean(comment && comment.trim());
          const commentKey = String(laborante.id_staff ?? laborante.user_email);

          return (
            <div key={laborante.user_email} className={styles.itemWrapper}>
              <label className={styles.item}>
                <input
                  type="checkbox"
                  checked={selected.includes(laborante.user_email)}
                  onChange={(e) => onToggleLaborante(laborante.user_email, e.target.checked)}
                />
                <span className={styles["item__text"]}>
                  <span className={styles["item__name"]}>{displayName(laborante)}</span>
                  <span className={styles["item_meta"]}>
                    <span className={styles["item_email"]}>{laborante.user_email}</span>
                    {onIsBusy(laborante) && <span className={styles.inv__busyTag}>Ocupado</span>}
                  </span>
                </span>
              </label>

              {hasComment && (
                <>
                  <button
                    type="button"
                    className={styles.commentButton}
                    aria-label={`Ver comentario de ${displayName(laborante)}`}
                    title="Ver comentario de disponibilidad"
                    onClick={() => setOpenCommentId((prev) => (prev === commentKey ? null : commentKey))}
                  >
                    <MessageSquareText size={14} />
                  </button>

                  {openCommentId === commentKey && (
                    <div className={styles.commentPopover} role="dialog" aria-live="polite">
                      <div className={styles.commentHeader}>
                        <span>Comentario</span>
                        <button
                          type="button"
                          className={styles.commentClose}
                          aria-label="Cerrar comentario"
                          onClick={() => setOpenCommentId(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <p className={styles.commentText}>{comment}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
    </div>
  );
}
