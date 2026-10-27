"use client";

/**
 * Vista de «Invitaciones» para el perfil coordinador.
 *
 * Placeholder hasta que esa vista se diseñe (la entidad de invitación
 * directa es dominio de otro sprint). Mantiene el mismo encabezado que la
 * variante laborante para que la página se vea consistente en ambos roles.
 */

import styles from "./CoordinadorInvitations.module.css";

export default function CoordinadorInvitations() {
  return (
    <div className={styles.invitaciones}>
      <header className={styles["invitaciones__header"]}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>Invitaciones</h1>
          <p className={styles.invitaciones__subtitle}>
            Gestiona las solicitudes de participación para laborantías y
            convocatorias escolares abiertas en los campus UFRO.
          </p>
        </div>
      </header>

      <p className={styles.invitaciones__placeholder}>
        Esta vista aún no está implementada para el perfil de coordinador.
        Próximamente aquí podrás gestionar las invitaciones directas a
        laborantes.
      </p>
    </div>
  );
}
