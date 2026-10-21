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
        <div className={styles.auth__brand}>
          <h1 className={styles.auth__title}>UNIVERSIDAD<br></br>DE LA FRONTERA</h1>
          <p className={styles.auth__subtitle}>
            Vinculación Temprana
          </p>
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
