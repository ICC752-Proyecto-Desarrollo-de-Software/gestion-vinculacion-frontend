import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { EVENT_COLORS } from "@/lib/calendario/colors";
import { pad, toDateInput, toTimeInput } from "@/lib/calendario/date";
import type { CalendarEvent, CalendarSlot } from "@/modules/calendario/types";
import "./TaskFormModal.css";

/* ------------------------------------------------------------------ *
 *  Button (lives anywhere on your page, outside the calendar)         *
 * ------------------------------------------------------------------ */
export function NewTaskButton({
  onClick,
  children = "New task",
}: {
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button type="button" className="task-new" onClick={onClick}>
      <span aria-hidden="true">+</span>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ *
 *  Form                                                               *
 * ------------------------------------------------------------------ */
interface FormValues {
  title: string;
  description: string;
  allDay: boolean;
  startDate: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endDate: string;
  endTime: string;
  color: string;
}

function plusOneHour(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h >= 23 ? "23:59" : `${pad(h + 1)}:${pad(m)}`;
}

function initialValues(slot?: CalendarSlot): FormValues {
  const allDay = slot?.allDay ?? false;
  let start: Date;
  if (slot) {
    start = new Date(slot.date);
    if (allDay) start.setHours(9, 0, 0, 0); // sensible time if the user turns "All day" off
  } else {
    start = new Date(); // opened from the button: next full hour
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
  }
  const end = new Date(start.getTime() + 60 * 60000);
  return {
    title: "",
    description: "",
    allDay,
    startDate: toDateInput(start),
    startTime: toTimeInput(start),
    endDate: toDateInput(allDay ? start : end),
    endTime: toTimeInput(end),
    color: EVENT_COLORS[0]!,
  };
}

function TaskForm({
  slot,
  titleId,
  onCancel,
  onSubmit,
}: {
  slot?: CalendarSlot;
  titleId: string;
  onCancel: () => void;
  onSubmit: (event: CalendarEvent) => void;
}) {
  const [values, setValues] = useState<FormValues>(() => initialValues(slot));
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<FormValues>) => {
    setError(null);
    setValues((prev) => {
      const next = { ...prev, ...patch };
      // Keep the end from landing before the start when the start moves
      if ("startDate" in patch || "startTime" in patch || "allDay" in patch) {
        if (next.endDate < next.startDate) next.endDate = next.startDate;
        if (!next.allDay && next.endDate === next.startDate && next.endTime <= next.startTime) {
          next.endTime = plusOneHour(next.startTime);
        }
      }
      return next;
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = values;
    const title = v.title.trim();
    if (!title) return setError("Add a title for the task.");

    if (v.allDay) {
      if (v.endDate < v.startDate) return setError("The end date can't be before the start date.");
    } else if (`${v.endDate}T${v.endTime}` <= `${v.startDate}T${v.startTime}`) {
      return setError("The end has to be after the start.");
    }

    const common = {
      id: `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      description: v.description.trim() || undefined,
      color: v.color,
    };
    onSubmit(
      v.allDay
        ? { ...common, start: v.startDate, end: v.endDate !== v.startDate ? v.endDate : undefined }
        : { ...common, start: `${v.startDate}T${v.startTime}`, end: `${v.endDate}T${v.endTime}` }
    );
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <header className="task-form__head">
        <h2 id={titleId} className="task-form__title">
          New task
        </h2>
        <button type="button" className="task-form__close" onClick={onCancel} aria-label="Close">
          ×
        </button>
      </header>

      <label className="task-field">
        <span className="task-field__label">Title</span>
        <input
          data-autofocus
          className="task-input"
          required
          maxLength={120}
          placeholder="What needs to get done?"
          value={values.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>

      <label className="task-check">
        <input
          type="checkbox"
          checked={values.allDay}
          onChange={(e) => update({ allDay: e.target.checked })}
        />
        All day
      </label>

      <fieldset className="task-field">
        <legend className="task-field__label">Starts</legend>
        <div className={`task-row${values.allDay ? " task-row--date-only" : ""}`}>
          <input
            type="date"
            className="task-input"
            required
            aria-label="Start date"
            value={values.startDate}
            onChange={(e) => update({ startDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className="task-input"
              required
              aria-label="Start time"
              value={values.startTime}
              onChange={(e) => update({ startTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="task-field">
        <legend className="task-field__label">Ends</legend>
        <div className={`task-row${values.allDay ? " task-row--date-only" : ""}`}>
          <input
            type="date"
            className="task-input"
            required
            aria-label="End date"
            min={values.startDate}
            value={values.endDate}
            onChange={(e) => update({ endDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className="task-input"
              required
              aria-label="End time"
              value={values.endTime}
              onChange={(e) => update({ endTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <label className="task-field">
        <span className="task-field__label">Description</span>
        <textarea
          className="task-input task-input--area"
          rows={3}
          placeholder="Optional"
          value={values.description}
          onChange={(e) => update({ description: e.target.value })}
        />
      </label>

      <fieldset className="task-field">
        <legend className="task-field__label">Color</legend>
        <div className="task-colors">
          {EVENT_COLORS.map((c, i) => (
            <label key={c} className="task-color">
              <input
                type="radio"
                name="task-color"
                value={c}
                aria-label={`Color ${i + 1}`}
                checked={values.color === c}
                onChange={() => update({ color: c })}
              />
              <span style={{ background: c, "--swatch": c } as CSSProperties} />
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="task-form__error">
          {error}
        </p>
      )}

      <footer className="task-form__actions">
        <button type="button" className="task-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="task-btn task-btn--primary">
          Create task
        </button>
      </footer>
    </form>
  );
}

/* ------------------------------------------------------------------ *
 *  Modal (native <dialog>: focus trap, Escape and inert background    *
 *  come from the browser)                                             *
 * ------------------------------------------------------------------ */
export interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Receives a ready-to-use CalendarEvent (with a generated id). */
  onSubmit: (event: CalendarEvent) => void;
  /** Pre-fills the date (and time) from a calendar press. Defaults to the next full hour today. */
  slot?: CalendarSlot;
}

export default function TaskFormModal({ open, onClose, onSubmit, slot }: TaskFormModalProps) {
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
      className="task-dialog"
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
      {open && <TaskForm slot={slot} titleId={titleId} onCancel={onClose} onSubmit={onSubmit} />}
    </dialog>
  );
}