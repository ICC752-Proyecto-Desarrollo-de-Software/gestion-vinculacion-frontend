import type { ReactNode } from "react";
import styles from "./LaboranteIdentity.module.css";

export interface LaboranteIdentityProps {
  email: string;
  name?: string | null;
  lastname?: string | null;
  rut?: string | null;
  /** Etiqueta adicional en la línea de metadatos (ej. badge "Ocupado"). */
  badge?: ReactNode;
}

export function LaboranteIdentity({
  email,
  name,
  lastname,
  rut,
  badge,
}: LaboranteIdentityProps) {
  const fullName = `${name ?? ""} ${lastname ?? ""}`.trim();
  const primaryText = fullName || email;
  const initial = email ? email.charAt(0).toUpperCase() : "?";
  const cleanRut = rut?.trim() || null;

  const hasMeta = Boolean(fullName || cleanRut || badge);

  return (
    <span className={styles.identity}>
      <span className={styles["identity__avatar"]} aria-hidden="true">
        {initial}
      </span>

      <span className={styles["identity__text"]}>
        <span className={styles["identity__name"]}>{primaryText}</span>

        {hasMeta && (
          <span className={styles["identity__meta"]}>
            {fullName && (
              <span className={styles["identity__detail"]}>{email}</span>
            )}

            {fullName && cleanRut && (
              <span className={styles["identity__separator"]} aria-hidden="true">
                ·
              </span>
            )}

            {cleanRut && (
              <span className={styles["identity__detail"]}>{cleanRut}</span>
            )}

            {badge}
          </span>
        )}
      </span>
    </span>
  );
}