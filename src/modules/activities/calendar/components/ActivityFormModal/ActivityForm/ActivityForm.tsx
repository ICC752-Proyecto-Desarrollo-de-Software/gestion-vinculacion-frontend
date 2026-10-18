import { CalendarEvent, CalendarSlot } from "../../../../../../modules/calendar/types/types";
import { EVENT_COLORS } from "@/modules/activities/calendar/lib/colors";
import { pad, toDateInput, toTimeInput } from "@/modules/activities/calendar/lib/date";
import { CSSProperties, FormEvent, useState } from "react";
import "./ActivityForm.css";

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

export function ActivityForm({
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
    if (!title) return setError("Add a title for the activity.");

    if (v.allDay) {
      if (v.endDate < v.startDate) return setError("The end date can't be before the start date.");
    } else if (`${v.endDate}T${v.endTime}` <= `${v.startDate}T${v.startTime}`) {
      return setError("The end has to be after the start.");
    }

    const common = {
      id: `activity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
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
    <form className="activity-form" onSubmit={handleSubmit}>
      <header className="activity-form__head">
        <h2 id={titleId} className="activity-form__title">
          New activity
        </h2>
        <button type="button" className="activity-form__close" onClick={onCancel} aria-label="Close">
          ×
        </button>
      </header>

      <label className="activity-field">
        <span className="activity-field__label">Title</span>
        <input
          data-autofocus
          className="activity-input"
          required
          maxLength={120}
          placeholder="What needs to get done?"
          value={values.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>

      <label className="activity-check">
        <input
          type="checkbox"
          checked={values.allDay}
          onChange={(e) => update({ allDay: e.target.checked })}
        />
        All day
      </label>

      <fieldset className="activity-field">
        <legend className="activity-field__label">Starts</legend>
        <div className={`activity-row${values.allDay ? " activity-row--date-only" : ""}`}>
          <input
            type="date"
            className="activity-input"
            required
            aria-label="Start date"
            value={values.startDate}
            onChange={(e) => update({ startDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className="activity-input"
              required
              aria-label="Start time"
              value={values.startTime}
              onChange={(e) => update({ startTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="activity-field">
        <legend className="activity-field__label">Ends</legend>
        <div className={`activity-row${values.allDay ? " activity-row--date-only" : ""}`}>
          <input
            type="date"
            className="activity-input"
            required
            aria-label="End date"
            min={values.startDate}
            value={values.endDate}
            onChange={(e) => update({ endDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className="activity-input"
              required
              aria-label="End time"
              value={values.endTime}
              onChange={(e) => update({ endTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <label className="activity-field">
        <span className="activity-field__label">Description</span>
        <textarea
          className="activity-input activity-input--area"
          rows={3}
          placeholder="Optional"
          value={values.description}
          onChange={(e) => update({ description: e.target.value })}
        />
      </label>

      <fieldset className="activity-field">
        <legend className="activity-field__label">Color</legend>
        <div className="activity-colors">
          {EVENT_COLORS.map((c, i) => (
            <label key={c} className="activity-color">
              <input
                type="radio"
                name="activity-color"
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
        <p role="alert" className="activity-form__error">
          {error}
        </p>
      )}

      <footer className="activity-form__actions">
        <button type="button" className="activity-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="activity-btn activity-btn--primary">
          Create activity
        </button>
      </footer>
    </form>
  );
}