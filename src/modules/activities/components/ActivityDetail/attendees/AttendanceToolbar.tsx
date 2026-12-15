"use client";

/**
 * Toolbar de la pestaña «Asistentes»: chips de resumen (asistieron /
 * pendientes) + botón «Registrar asistencia».
 *
 * Los chips solo se pintan cuando la asistencia ya cargó (hoy eso implica
 * coordinador en actividad finalizada); el botón es solo coordinador. El
 * formulario embebido sustituye a la toolbar mientras está abierto.
 */
import shared from "@/styles/shared.module.css";
import styles from "../ActivityDetail.module.css";

interface AttendanceToolbarProps {
  /** Totales ya calculados (`countAttendance`); `null` si aún no cargaron. */
  totals: { totalAttended: number; totalPending: number } | null;
  /** Muestra el botón de registro (coordinador + actividad registrable). */
  canRegister: boolean;
  open: boolean;
  onToggle: () => void;
}

export default function AttendanceToolbar({
  totals,
  canRegister,
  open,
  onToggle,
}: AttendanceToolbarProps) {
  if (!canRegister && !totals) return null;

  return (
    <div className={styles.attendanceToolbar}>
      {totals && (
        <div className={styles.attendanceSummary} aria-live="polite">
          <span
            className={`${shared["info-chip"]}${totals.totalAttended === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}
          >
            <span className={shared["info-chip__count"]}>
              {totals.totalAttended}
            </span>
            Asistieron
          </span>
          <span
            className={`${shared["info-chip"]}${totals.totalPending === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}
          >
            <span className={shared["info-chip__count"]}>
              {totals.totalPending}
            </span>
            Pendientes
          </span>
        </div>
      )}
      {canRegister && (
        <button
          type="button"
          className={shared["btn-secondary"]}
          onClick={onToggle}
          aria-expanded={open}
        >
          Registrar asistencia
        </button>
      )}
    </div>
  );
}
