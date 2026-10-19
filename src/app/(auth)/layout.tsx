import React from "react";
import styles from "./layout.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.auth}>
      <aside className={styles["auth__sidebar"]}>
        <div className={styles["auth__brand-card"]}>
          <div className={styles.auth__brand}>
            <h1 className={styles.auth__title}>UNIVERSIDAD</h1>
            <h2 className={styles.auth__subtitle}>
              DE LA FRONTERA
            </h2>
            <div className={styles.auth__divider} />
            <p className={styles.auth__tagline}>
              Vinculación Temprana
            </p>
          </div>
        </div>
      </aside>

      <main className={styles["auth__content"]}>
        <div className={styles["auth__content-inner"]}>
          {children}
        </div>
      </main>
    </div>
  );
}
