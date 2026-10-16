import { useEffect, useId, useRef, type ReactNode } from "react";
import { colorVars } from "@/lib/calendario/colors";
import "./Modal.css";

/**
 * Modal shell built on the native <dialog>: focus trap, Escape and inert
 * background come from the browser. The dialog stays mounted and is shown
 * via showModal() while `open` is true.
 */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** Id of the element that titles the dialog (for aria-labelledby). */
  labelledBy?: string;
  /** Re-focus the dialog whenever this changes (e.g. the content swapped). */
  focusKey?: string;
  /** Sets --activity-color, which accents the top border. */
  accent?: string;
  children: ReactNode;
}

export default function Modal({
  open,
  onClose,
  labelledBy,
  focusKey,
  accent,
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

  // Focus the dialog itself on open and whenever its content changes,
  // so screen readers announce the current title.
  useEffect(() => {
    if (open) dialogRef.current?.focus();
  }, [open, focusKey]);

  return (
    <dialog
      ref={dialogRef}
      className="cal-dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={accent ? colorVars(accent) : undefined}
      // fires for Escape too; ignored when we closed it ourselves
      onClose={() => {
        if (open) onClose();
      }}
      // pressing the dimmed backdrop (the dialog element itself) closes it
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* mounted only while open, so every opening starts fresh */}
      {open && (
        <div className="cal-dialog__inner">
          <button type="button" className="cal-dialog__close" onClick={onClose} aria-label="Close">
            ×
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
