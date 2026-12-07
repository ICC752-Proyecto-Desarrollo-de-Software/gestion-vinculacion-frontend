import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import styles from "./Modal.module.css";

/**
 * Slot de cabecera: el `<div>` que va entre el título y el botón cerrar.
 * Un descendiente (p. ej. `ActivityDetail`) puede portalar controles propios
 * aquí sin que el diálogo tenga que conocerlos.
 */
const HeaderSlotContext = createContext<HTMLElement | null>(null);

/**
 * Devuelve el nodo del slot de cabecera del diálogo más cercano.
 * `null` mientras el header no exista (diálogo sin título ni `×`) o no monte.
 */
export function useModalHeaderSlot() {
  return useContext(HeaderSlotContext);
}

/**
 * Generic dialog shell built on the native <dialog>. The browser handles focus
 * trapping, Escape, and backdrop inertness; the caller decides what content to
 * render inside.
 *
 * Si se pasa `title` y/o `footer`, el diálogo adopta la estructura de tres zonas:
 *
 *   header (fijo)   ← título + slot de acciones + botón cerrar
 *   body   (scroll) ← único contenedor con scroll
 *   footer (fijo)   ← acciones / contenido auxiliar
 *
 * Sin `title` ni `footer` se mantiene el layout anterior (botón de cerrar
 * absoluto y contenido directamente dentro del diálogo).
 */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** Título opcional: va en la cabecera fija y nombra el diálogo (aria-labelledby). */
  title?: ReactNode;
  /** Contenido opcional del footer fijo (se pinta bajo el área de scroll). */
  footer?: ReactNode;
  /**
   * Fuerza (true) o desactiva (false) la estructura header / body / footer.
   * Por defecto se activa sola cuando hay `title` o `footer`.
   */
  structured?: boolean;
  /** aria-label del botón de cerrar integrado. */
  closeLabel?: string;
  /** Id of the element that titles the dialog (for aria-labelledby). Gana sobre `title`. */
  labelledBy?: string;
  /** Re-focus the dialog whenever this changes (e.g. the content swapped). */
  focusKey?: string;
  /** Sets the dialog accent color via CSS custom property on the root element. */
  accent?: string;
  /** Optional class for the dialog root. */
  dialogClassName?: string;
  /** Optional class for the inner wrapper. */
  innerClassName?: string;
  /** Optional class for the close button. */
  closeButtonClassName?: string;
  /** Skip the built-in close button (the caller renders its own). */
  hideCloseButton?: boolean;
  /**
   * Fuerza la cabecera (header) aunque no haya `title` ni botón cerrar:
   * necesario cuando el caller portaliza sus propios controles al slot.
   */
  forceHeader?: boolean;
  children: ReactNode;
}

export default function Modal({
  open,
  onClose,
  title,
  footer,
  structured: forceStructured,
  closeLabel = "Close",
  labelledBy,
  focusKey,
  accent,
  dialogClassName,
  innerClassName,
  closeButtonClassName,
  hideCloseButton = false,
  forceHeader = false,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fallbackId = useId();

  const hasTitle = Boolean(title);
  const hasFooter = Boolean(footer);
  // Con título o footer se activa la estructura header / body / footer.
  const structured = forceStructured ?? (hasTitle || hasFooter);

  // Nodo del slot de cabecera para portales de los hijos del body.
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);

  // Solo apuntamos aria-labelledby a un id que exista de verdad.
  const labelId = labelledBy ?? (hasTitle ? fallbackId : undefined);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    // Si algún hijo marca [data-autofocus], ese recibe el foco; si no, el diálogo.
    const target = dialog?.querySelector<HTMLElement>("[data-autofocus]");
    (target ?? dialog)?.focus();
  }, [open, focusKey]);

  const closeButton = !hideCloseButton && (
    <button
      type="button"
      className={closeButtonClassName ?? styles["ui-dialog__close"]}
      onClick={onClose}
      aria-label={closeLabel}
    >
      <X size={20} />
    </button>
  );

  return (
    <dialog
      ref={dialogRef}
      className={[
        dialogClassName ?? styles["ui-dialog"],
        // La estructura (flex + tope de altura) se aplica también cuando el
        // caller pasa su propio `dialogClassName`; el caller solo pone el aspecto.
        structured ? styles["ui-dialog--structured"] : null,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-labelledby={labelId}
      tabIndex={-1}
      style={accent ? ({ "--dialog-accent": accent } as CSSProperties) : undefined}
      onClose={() => {
        if (open) onClose();
      }}
      onCancel={(event) => {
        // Escape: se previene el cierre nativo para que el caller pueda
        // interceptarlo (p. ej. confirmar cambios sin guardar). El cierre real
        // ocurre cuando el estado `open` pasa a false.
        event.preventDefault();
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={innerClassName ?? styles["ui-dialog__inner"]}>
          {structured ? (
            <>
              {(hasTitle || closeButton || forceHeader) && (
                <header className={styles["ui-dialog__header"]}>
                  {hasTitle && (
                    <h2 id={fallbackId} className={styles["ui-dialog__title"]}>
                      {title}
                    </h2>
                  )}
                  <div
                    ref={(node) => setHeaderSlot(node)}
                    className={styles["ui-dialog__header-slot"]}
                  />
                  {closeButton}
                </header>
              )}

              <div className={styles["ui-dialog__body"]}>
                <HeaderSlotContext.Provider value={headerSlot}>
                  {children}
                </HeaderSlotContext.Provider>
              </div>

              {hasFooter && (
                <div className={styles["ui-dialog__footer"]}>{footer}</div>
              )}
            </>
          ) : (
            <>
              {closeButton}
              {children}
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
