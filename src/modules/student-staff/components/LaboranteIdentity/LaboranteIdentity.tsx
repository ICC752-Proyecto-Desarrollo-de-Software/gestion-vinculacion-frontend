import { Fragment, type ReactNode } from "react";
import styles from "./LaboranteIdentity.module.css";

export interface LaboranteIdentityProps {
  email: string;
  name?: string | null;
  lastname?: string | null;
  rut?: string | null;
  degree?: string | null;
  /** Etiqueta adicional en la línea de metadatos (ej. badge "Ocupado"). */
  badge?: ReactNode;
  /** Si se define, hace que el nombre sea clickeable con subrayado en hover. */
  onNameClick?: () => void;
}

export function LaboranteIdentity({
  email,
  name,
  lastname,
  rut,
  degree,
  badge,
  onNameClick,
}: LaboranteIdentityProps) {
  const fullName = `${name ?? ""} ${lastname ?? ""}`.trim();
  const primaryText = fullName || email;
  const initial = email ? email.charAt(0).toUpperCase() : "?";
  const cleanRut = rut?.trim() || null;
  const cleanDegree = degree?.trim() || null;

  const metaItems = [
    fullName ? email : null,
    cleanRut,
    cleanDegree,
  ].filter((item): item is string => Boolean(item));

  const hasMeta = metaItems.length > 0 || Boolean(badge);

  return (
    <span className={styles.identity}>
      <span className={styles["identity__avatar"]} aria-hidden="true">
        {initial}
      </span>

      <span className={styles["identity__text"]}>
        {onNameClick ? (
          <button
            type="button"
            onClick={onNameClick}
            className={`${styles["identity__name"]} ${styles["identity__name--clickable"]}`}
          >
            {primaryText}
          </button>
        ) : (
          <span className={styles["identity__name"]}>{primaryText}</span>
        )}

        {hasMeta && (
          <span className={styles["identity__meta"]}>
            {metaItems.map((item, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <span
                    className={styles["identity__separator"]}
                    aria-hidden="true"
                  >
                    ·
                  </span>
                )}
                <span className={styles["identity__detail"]}>{item}</span>
              </Fragment>
            ))}

            {badge}
          </span>
        )}
      </span>
    </span>
  );
}
