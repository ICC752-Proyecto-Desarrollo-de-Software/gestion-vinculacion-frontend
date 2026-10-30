import styles from "./ErrorState.module.css";
import shared from "@/styles/shared.module.css";

interface ErrorStateProps {
  /** Título del bloque (por defecto genérico). */
  title?: string;
  /** Explicación breve para la persona usuaria. */
  message?: string;
  /** Si se pasa, muestra un botón "Reintentar" que lo invoca (p. ej. `reset()` de un error boundary). */
  onRetry?: () => void;
}

/**
 * Estado de error de interfaz (fallo inesperado al renderizar o al cargar).
 *
 * No es un boundary en sí: lo usan los archivos de convención
 * `app/error.tsx` (que reciben `reset()` de Next) o cualquier pantalla que
 * quiera mostrar un fallo con reintento.
 */
export default function ErrorState({
  title = "Algo salió mal",
  message = "No pudimos cargar esta sección. Intenta de nuevo.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className={`${shared["card"]} ${styles["error-state"]}`} role="alert">
      <div className={styles["error-state__badge"]} aria-hidden="true">
        !
      </div>
      <h2 className={styles["error-state__title"]}>{title}</h2>
      <p className={styles["error-state__message"]}>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`${shared["btn-secondary"]} ${styles["error-state__button"]}`}
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
