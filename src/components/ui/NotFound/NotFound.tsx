import Link from "next/link";
import styles from "./NotFound.module.css";
import shared from "@/styles/shared.module.css";

interface NotFoundProps {
  /** Código que se muestra (por defecto `404`). */
  code?: string;
}

/**
 * Página de ruta inexistente (404).
 *
 * Se exporta desde `app/not-found.tsx`; vive aquí para no meter componentes
 * escritos a mano en `app`.
 */
export default function NotFound({ code = "404" }: NotFoundProps) {
  return (
    <div className={styles["not-found"]} role="alert">
      <p className={styles["not-found__code"]}>{code}</p>
      <h1 className={styles["not-found__title"]}>Página no encontrada</h1>
      <p className={styles["not-found__message"]}>
        La dirección que buscas no existe o fue movida.
      </p>
      <Link href="/" className={`${shared["btn-secondary"]} ${styles["not-found__link"]}`}>
        Volver al inicio
      </Link>
    </div>
  );
}
