import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./Modal.module.css";

/**
 * Generic dialog shell built on the native <dialog>. The browser handles focus
 * trapping, Escape, and backdrop inertness; the caller decides what content to
 * render inside.
 */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** Id of the element that titles the dialog (for aria-labelledby). */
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
  children: ReactNode;
}

export default function Modal({
  open,
  onClose,
  labelledBy,
  focusKey,
  accent,
  dialogClassName,
  innerClassName,
  closeButtonClassName,
  hideCloseButton = false,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fallbackId = useId();
  const titleId = labelledBy ?? fallbackId;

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
    if (open) dialogRef.current?.focus();
  }, [open, focusKey]);

  return (
    <dialog
      ref={dialogRef}
      className={dialogClassName ?? styles["ui-dialog"]}
      aria-labelledby={titleId}
      tabIndex={-1}
      style={accent ? ({ "--dialog-accent": accent } as CSSProperties) : undefined}
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={innerClassName ?? styles["ui-dialog__inner"]}>
          {!hideCloseButton && (
            <button
              type="button"
              className={closeButtonClassName ?? styles["ui-dialog__close"]}
              onClick={onClose}
              aria-label="Close"
            >
              <X size={16}></X>
            </button>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
