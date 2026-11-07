import type { ReactNode } from "react";
import Modal from "@/components/ui/Modal/Modal";
import styles from "./SideSheet.module.css";

/**
 * Side sheet: panel modal anclado al borde derecho que se desliza sobre la
 * página actual (en vez de navegar a una ruta propia).
 *
 * Es un wrapper fino del `Modal`: él aporta el ciclo de vida del <dialog>, el
 * foco, Escape, el cierre por backdrop, el bloqueo del scroll de la página y la
 * estructura header (fijo) / body (scroll) / footer (fijo). Aquí solo se
 * define la posición y el aspecto del panel (ver SideSheet.module.css).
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
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={footer}
      focusKey={focusKey}
      // Siempre con header/body/footer, aunque no haya título ni footer.
      structured
      closeLabel="Cerrar detalle"
      dialogClassName={styles["side-sheet"]}
    >
      {children}
    </Modal>
  );
}
