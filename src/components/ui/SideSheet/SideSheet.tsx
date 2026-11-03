import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import Modal from "@/components/ui/Modal/Modal";
import styles from "./SideSheet.module.css";

/**
 * Side sheet: panel modal anclado al borde derecho que se desliza sobre la
 * página actual (en vez de navegar a una ruta propia).
 *
 * Es un wrapper del `Modal` (native `<dialog>`): reutiliza su ciclo de vida
 * (`showModal`/`close`), el trap de foco, Escape y el cierre por clic en el
 * backdrop. Aquí se aporta la posición y la estructura de tres zonas:
 *
 *   header (fijo)  ← título + botón cerrar
 *   body   (scroll)← único contenedor con scroll
 *   footer (fijo)  ← degradado suave + contenido (link de Google Calendar…)
 *
 * El botón de cerrar es propio (por eso `hideCloseButton` al Modal): vive en
 * la fila del header y no tapa el contenido al hacer scroll.
 */
export interface SideSheetProps {
  open: boolean;
  onClose: () => void;
  /** Título del panel: va en el header fijo y nombra el diálogo (aria-labelledby). */
  title?: ReactNode;
  /** Re-enfoca el panel cuando cambia (p. ej. cambia el contenido). */
  focusKey?: string;
  /** Contenido del footer fijo (opcional; se pinta bajo el área de scroll). */
  footer?: ReactNode;
  children: ReactNode;
}

export default function SideSheet({
  open,
  onClose,
  title,
  focusKey,
  footer,
  children,
}: SideSheetProps) {
  const titleId = useId();

  // Bloquea el scroll de la página de atrás mientras el panel está abierto:
  // `showModal()` deja la página inerte para clics/foco, pero la rueda del
  // ratón (sobre el backdrop o el panel) seguiría scrolleándola.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy={title ? titleId : undefined}
      focusKey={focusKey}
      hideCloseButton
      dialogClassName={styles["side-sheet"]}
      innerClassName={styles["side-sheet__inner"]}
    >
      <header className={styles["side-sheet__header"]}>
        {title && (
          <h2 id={titleId} className={styles["side-sheet__title"]}>
            {title}
          </h2>
        )}
        <button
          type="button"
          className={styles["side-sheet__close"]}
          onClick={onClose}
          aria-label="Cerrar detalle"
        >
          <X size={16} />
        </button>
      </header>

      <div className={styles["side-sheet__body"]}>{children}</div>

      {footer && <div className={styles["side-sheet__footer"]}>{footer}</div>}
    </Modal>
  );
}
