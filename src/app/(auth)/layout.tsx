import React from "react";
import Image from "next/image";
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
          <Image
            src="/logo_vct_lt.png"
            alt="Vinculación Temprana UFRO"
            width={904}
            height={904}
            style={{ width: "280px", height: "auto" }}
            className={styles.auth__logo}
            priority
          />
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
