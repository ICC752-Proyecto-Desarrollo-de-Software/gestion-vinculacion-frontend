import { useState } from "react";
import { MessageCircleMore, X } from "lucide-react";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./LaboranteList.module.css";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";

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
  /** Mensaje alternativo para la lista vacía (p. ej. "…ya están invitados"). */
  emptyMessage?: string | null;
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
  emptyMessage,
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

          return (
            <div key={laborante.user_email} className={styles.row}>
              <div className={styles.itemWrapper}>
                <button
                  type="button"
                  className={styles.item}
                  aria-pressed={isSelected}
                  onClick={() => onToggleLaborante(laborante.user_email, !isSelected)}
                >
                  <LaboranteIdentity
                    email={laborante.user_email}
                    name={laborante.user_name}
                    lastname={laborante.user_lastname}
                    badge={
                      onIsBusy(laborante) ? (
                        <span className={styles.inv__busyTag}>Ocupado</span>
                      ) : null
                    }
                  />
                </button>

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
              </div>

              {commentPanel}
            </div>
          );
        })}
    </div>
  );
}
