import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import Modal, { useModalHeaderSlot } from "@/components/ui/Modal/Modal";
import styles from "./SideSheet.module.css";

/**
 * Side sheet: panel modal anclado al borde derecho que se desliza sobre la
 * página actual (en vez de navegar a una ruta propia).
 *
 * Es un wrapper fino del `Modal`: él aporta el ciclo de vida del <dialog>, el
 * foco, Escape, el cierre por backdrop, el bloqueo del scroll de la página y la
 * estructura header (fijo) / body (scroll) / footer (fijo). Aquí solo se
 * define la posición, el aspecto del panel y el comportamiento de pila
 * (ver SideSheet.module.css).
 *
 * Pila de hojas (`SheetStackProvider`): cuando hay otra hoja encima, la prop
 * `shifted` desplaza esta a la derecha, casi fuera de vista (deja un canto de
 * 8px visible en el borde derecho), con transición; al quitar la hoja de
 * encima vuelve a su posición. Su `::backdrop` sigue atenuando la página (es
 * la hoja de abajo); el de las apiladas va transparente (clase
 * `stack-entry`). `onBack` reemplaza el × por un botón «Volver» en la
 * cabecera (modo apilado).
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
  /**
   * Hay una hoja apilada encima: el panel se desplaza a la derecha (casi
   * fuera de vista, deja un canto de 8px visible). Su backdrop sigue
   * atenuando la página.
   */
  shifted?: boolean;
  /** Reemplaza el × por un botón «Volver» (la cabecera se fuerza a existir). */
  onBack?: () => void;
  /** Nombre accesible (aria-label/title) del botón «Volver»: es solo ícono. */
  backLabel?: string;
  /** aria-label del botón ×. */
  closeLabel?: string;
  children: ReactNode;
}

/** Portaliza el botón «Volver» (solo ícono) al slot de la cabecera del Modal. */
function SheetBackButton({ label, onBack }: { label: string; onBack: () => void }) {
  const slot = useModalHeaderSlot();
  if (!slot) return null;

  return createPortal(
    <button
      type="button"
      className={styles["side-sheet__back"]}
      onClick={onBack}
      aria-label={label}
      title={label}
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </button>,
    slot,
  );
}

export default function SideSheet({
  open,
  onClose,
  title,
  focusKey,
  footer,
  shifted,
  onBack,
  backLabel = "Volver",
  closeLabel = "Cerrar detalle",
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
      closeLabel={closeLabel}
      // Con «Volver» el × desaparece; el header existe solo por el slot.
      hideCloseButton={Boolean(onBack)}
      forceHeader={Boolean(onBack)}
      dialogClassName={[
        styles["side-sheet"],
        shifted ? styles["side-sheet--pushed"] : null,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {onBack && <SheetBackButton label={backLabel} onBack={onBack} />}
      {children}
    </Modal>
  );
}
