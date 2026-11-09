import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./InviteLaborantes.module.css";

export interface LaboranteListProps {
  loading: boolean;
  /** Error al cargar la lista (mensaje a mostrar en lugar del estado vacío). */
  error?: string | null;
  filtered: StaffProfileResponse[];
  selected: string[];
  onToggleLaborante: (email: string, checked: boolean) => void;
  onIsBusy: (laborante: StaffProfileResponse) => boolean;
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
  laborantesLength,
}: LaboranteListProps) {
  return (
    <div className={styles.inv__list} role="group" aria-label="Laborantes disponibles">
      {loading && <p className={styles.inv__hint}>Cargando laborantes…</p>}

      {!loading && error && (
        <p className={styles.inv__hint} role="alert">
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className={styles.inv__hint}>
          {laborantesLength === 0
            ? "No hay laborantes aprobados disponibles."
            : "Ningún laborante coincide con la búsqueda o los filtros seleccionados."}
        </p>
      )}

      {!loading &&
        filtered.map((laborante) => (
          <label key={laborante.user_email} className={styles.inv__item}>
            <input
              type="checkbox"
              checked={selected.includes(laborante.user_email)}
              onChange={(e) => onToggleLaborante(laborante.user_email, e.target.checked)}
            />
            <span className={styles.inv__itemText}>
              <span className={styles.inv__itemName}>{displayName(laborante)}</span>
              <span className={styles.inv__itemMeta}>
                <span className={styles.inv__itemEmail}>{laborante.user_email}</span>
                {onIsBusy(laborante) && <span className={styles.inv__busyTag}>Ocupado</span>}
              </span>
            </span>
          </label>
        ))}
    </div>
  );
}
