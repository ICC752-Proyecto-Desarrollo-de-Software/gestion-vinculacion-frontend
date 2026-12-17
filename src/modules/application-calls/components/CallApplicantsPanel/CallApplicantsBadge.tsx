import styles from "./CallApplicantsPanel.module.css";

/**
 * Chip de estado de la convocatoria («Convocatoria Abierta»/«Cerrada»).
 * Compartido por el modal (cabecera) y la sheet (cabecera del body).
 */
export interface CallApplicantsBadgeProps {
  isClosed: boolean;
}

export default function CallApplicantsBadge({ isClosed }: CallApplicantsBadgeProps) {
  return (
    <span
      className={`${styles["call-badge"]} ${
        isClosed ? styles["call-badge--cerrada"] : styles["call-badge--abierta"]
      }`}
    >
      {isClosed ? "Convocatoria Cerrada" : "Convocatoria Abierta"}
    </span>
  );
}
