import Skeleton from "@/components/ui/Skeleton/Skeleton";
import styles from "./PageSkeleton.module.css";

/**
 * Skeleton del contenido principal del dashboard.
 *
 * Se muestra mientras `AuthGuard`/`RoleGuard` resuelven sesión y rol (y
 * también durante el `router.replace` de una ruta denegada), para que el
 * layout completo —sidebar, footer y área de contenido— ya esté pintado en
 * lugar de una pantalla en blanco con "Cargando…".
 *
 * Es deliberadamente genérico (título + tarjetas + bloque ancho): sirve para
 * cualquier ruta del dashboard, real o stub.
 */
export default function PageSkeleton() {
  return (
    <div className={styles["page-skeleton"]} role="status" aria-live="polite">
      <span className={styles["page-skeleton__sr-only"]}>Cargando…</span>

      {/* Título de la página */}
      <Skeleton width="14rem" height="1.5rem" className={styles["page-skeleton__title"]} />

      {/* Fila de tarjetas (KPIs) */}
      <div className={styles["page-skeleton__grid"]}>
        <Skeleton height="5.5rem" radius="0.75rem" />
        <Skeleton height="5.5rem" radius="0.75rem" />
        <Skeleton height="5.5rem" radius="0.75rem" />
      </div>

      {/* Bloque principal */}
      <Skeleton height="14rem" radius="0.75rem" />
    </div>
  );
}
