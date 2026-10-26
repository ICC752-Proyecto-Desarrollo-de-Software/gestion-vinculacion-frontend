"use client";

import { useEffect, useId, useRef } from "react";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import styles from "./ActivityFormModal.module.css";
import { ActivityForm } from "./ActivityForm/ActivityForm";

/* ------------------------------------------------------------------ *
 *  Modal (native <dialog>: focus trap, Escape and inert background    *
 *  come from the browser)                                             *
 * ------------------------------------------------------------------ */
export interface ActivityFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Receives a ready-to-use Activity (with a generated id). */
  onSubmit: (event: Activity) => void;
  /** Pre-fills the date (and time) from a calendar press. Defaults to the next full hour today. */
  slot?: CalendarSlot;
}

export default function ActivityFormModal({ open, onClose, onSubmit, slot }: ActivityFormModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles["activity-dialog"]}
      aria-labelledby={titleId}
      // fires for Escape too; ignored when we closed it ourselves
      onClose={() => {
        if (open) onClose();
      }}
      // pressing the dimmed backdrop (the dialog element itself) closes it
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* mounted only while open, so every opening starts with a fresh form */}
      {open && <ActivityForm slot={slot} titleId={titleId} onCancel={onClose} onSubmit={onSubmit} />}
    </dialog>
  );
}