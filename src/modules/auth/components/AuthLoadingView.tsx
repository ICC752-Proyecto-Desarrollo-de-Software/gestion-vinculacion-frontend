"use client";

import Image from "next/image";
import styles from "./AuthLoadingView.module.css";

interface AuthLoadingViewProps {
  message?: string;
  className?: string;
}

/**
 * Vista de carga de autenticación a pantalla completa.
 *
 * Muestra el estado de resolución de sesión (Firebase + backend) sin montar
 * el shell del dashboard ni exponer contenido protegido.
 *
 * La alternancia entre el logo claro (`/logo_ufro_carga.png`) y oscuro (`/logo_ufro_carga_lt.png`)
 * se delega 100% al CSS basado en `:root[data-theme="dark"]` y `prefers-color-scheme`.
 * Esto elimina por completo el parpadeo en la carga inicial (0ms flash), ya que el script
 * del `<head>` establece `data-theme` antes de pintar el DOM.
 */
export default function AuthLoadingView({
  className,
}: AuthLoadingViewProps) {
  return (
    <div
      className={`${styles["auth-loading"]} ${className ?? ""}`.trim()}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles["auth-loading__card"]}>
        <div className={styles["auth-loading__logo-wrapper"]}>
          {/* Logo modo claro (azul institucional) */}
          <Image
            src="/logo_ufro_carga_lt.png"
            alt="UFRO Vinculación Temprana"
            width={514}
            height={443}
            className={`${styles["auth-loading__logo"]} ${styles["auth-loading__logo--light"]}`}
            priority
          />

          {/* Logo modo oscuro (blanco) */}
          <Image
            src="/logo_ufro_carga.png"
            alt="UFRO Vinculación Temprana"
            width={514}
            height={443}
            className={`${styles["auth-loading__logo"]} ${styles["auth-loading__logo--dark"]}`}
            priority
          />
        </div>
      </div>
    </div>
  );
}
