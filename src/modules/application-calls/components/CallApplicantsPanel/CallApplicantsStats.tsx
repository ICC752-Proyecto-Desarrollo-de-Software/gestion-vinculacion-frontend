/**
 * Pills de conteos del panel de postulaciones (Total / Aceptadas /
 * Seleccionadas / En lista de espera / Rechadas).
 *
 * Solo layout: el padding/borde de la barra es del shell (`.dialog__stats`
 * en el modal; en la sheet va directo en el body, alineado al resto).
 */
import { totalApplications } from "../../api/application-calls.mapper";
import type { CallCounts } from "../../api/application-calls.types";
import styles from "./CallApplicantsPanel.module.css";

export interface CallApplicantsStatsProps {
  counts: CallCounts;
}

export default function CallApplicantsStats({ counts }: CallApplicantsStatsProps) {
  return (
    <div className={styles.stats}>
      <span className={styles["stat-pill"]}>
        Total: {totalApplications(counts)}
      </span>
      <span
        className={`${styles["stat-pill"]} ${styles["stat-pill--active"]}`}
      >
        Aceptadas: {counts.aceptada}
      </span>
      <span
        className={`${styles["stat-pill"]} ${styles["stat-pill--success"]}`}
      >
        Seleccionadas: {counts.seleccionada}
      </span>
      <span
        className={`${styles["stat-pill"]} ${styles["stat-pill--warning"]}`}
      >
        En lista de espera: {counts.en_espera}
      </span>
      {counts.rechazada > 0 && (
        <span className={styles["stat-pill"]}>
          Rechazadas: {counts.rechazada}
        </span>
      )}
    </div>
  );
}
