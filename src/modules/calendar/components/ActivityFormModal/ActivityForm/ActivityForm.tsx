import { CalendarSlot } from "@/modules/calendar/types/types";
import { ACTIVITY_TYPES, type ActivityType } from "@/modules/activities/types/activity";
import type { Activity } from "@/modules/activities/types/activity";
import type { ApplicationCallDraft } from "@/modules/application-calls/api";
import DegreeMultiselect from "@/modules/application-calls/components/DegreeMultiselect/DegreeMultiselect";
import { EVENT_COLORS } from "@/modules/calendar/lib/colors";
import { pad, toDateInput, toTimeInput } from "@/modules/calendar/lib/date";
import { CSSProperties, FormEvent, useState } from "react";
import styles from "./ActivityForm.module.css";

/** Etiquetas en español de cada `ActivityType` (solo presentación; el backend recibe el valor). */
const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  charla: "Charla",
  feria: "Feria",
  taller_vocacional: "Taller vocacional",
  conversatorio: "Conversatorio",
  pasantia: "Pasantía",
  otros: "Otros",
};

interface FormValues {
  title: string;
  description: string;
  allDay: boolean;
  startDate: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endDate: string;
  endTime: string;
  color: string;
  /** "" = sin seleccionar (obligatorio antes de enviar). */
  activityType: ActivityType | "";
}

/* ------------------------------------------------------------------ *
 *  Form                                                               *
 * ------------------------------------------------------------------ */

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
    activityType: "",
  };
}

export function ActivityForm({
  slot,
  titleId,
  onCancel,
  onSubmit,
  showCallSection = false,
}: {
  slot?: CalendarSlot;
  titleId: string;
  onCancel: () => void;
  /** Entrega la actividad y, si el usuario lo pidió, la intención de convocatoria. */
  onSubmit: (event: Activity, call?: ApplicationCallDraft) => void;
  /** Muestra el bloque «Abrir convocatoria» (solo coordinador). */
  showCallSection?: boolean;
}) {
  const [values, setValues] = useState<FormValues>(() => initialValues(slot));
  const [error, setError] = useState<string | null>(null);

  // Convocatoria (solo coordinador): `null` en `callDegrees` = todas las carreras.
  const [openCall, setOpenCall] = useState(false);
  const [callDegrees, setCallDegrees] = useState<number[] | null>(null);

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
    const activityType = v.activityType;
    if (!title) return setError("Add a title for the activity.");
    if (!activityType) return setError("Selecciona un tipo de actividad.");

    if (v.allDay) {
      if (v.endDate < v.startDate) return setError("The end date can't be before the start date.");
    } else if (`${v.endDate}T${v.endTime}` <= `${v.startDate}T${v.startTime}`) {
      return setError("The end has to be after the start.");
    }

    if (openCall && callDegrees !== null && callDegrees.length === 0) {
      return setError(
        "Selecciona al menos una carrera o marca «Todas las carreras».",
      );
    }

    const common = {
      id: `activity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      description: v.description.trim() || undefined,
      color: v.color,
      activityType,
    };
    const activity: Activity = v.allDay
      ? { ...common, start: v.startDate, end: v.endDate !== v.startDate ? v.endDate : undefined }
      : { ...common, start: `${v.startDate}T${v.startTime}`, end: `${v.endDate}T${v.endTime}` };

    onSubmit(
      activity,
      openCall ? { degreeIds: callDegrees ?? [] } : undefined,
    );
  };

  return (
    <form className={styles["activity-form"]} onSubmit={handleSubmit}>
      <header className={styles["activity-form__head"]}>
        <h2 id={titleId} className={styles["activity-form__title"]}>
          Nueva Actividad
        </h2>
        <button type="button" className={styles["activity-form__close"]} onClick={onCancel} aria-label="Close">
          ×
        </button>
      </header>

      <label className={styles["activity-field"]}>
        <span className={styles["activity-field__label"]}>Título</span>
        <input
          data-autofocus
          className={styles["activity-input"]}
          required
          maxLength={120}
          placeholder="What needs to get done?"
          value={values.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>

      <label className={styles["activity-field"]}>
        <span className={styles["activity-field__label"]}>Tipo de actividad</span>
        <select
          className={styles["activity-input"]}
          required
          aria-label="Tipo de actividad"
          value={values.activityType}
          onChange={(e) => update({ activityType: e.target.value as ActivityType | "" })}
        >
          <option value="" disabled>
            Seleccione un tipo…
          </option>
          {ACTIVITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {ACTIVITY_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>

      <label className={styles["activity-check"]}>
        <input type="checkbox" checked={values.allDay} onChange={(e) => update({ allDay: e.target.checked })} />
        Todo el día
      </label>

      <fieldset className={styles["activity-field"]}>
        <legend className={styles["activity-field__label"]}>Comienza</legend>
        <div className={`${styles["activity-row"]}${values.allDay ? ` ${styles["activity-row--date-only"]}` : ""}`}>
          <input
            type="date"
            className={styles["activity-input"]}
            required
            aria-label="Start date"
            value={values.startDate}
            onChange={(e) => update({ startDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className={styles["activity-input"]}
              required
              aria-label="Start time"
              value={values.startTime}
              onChange={(e) => update({ startTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <fieldset className={styles["activity-field"]}>
        <legend className={styles["activity-field__label"]}>Termina</legend>
        <div className={`${styles["activity-row"]}${values.allDay ? ` ${styles["activity-row--date-only"]}` : ""}`}>
          <input
            type="date"
            className={styles["activity-input"]}
            required
            aria-label="End date"
            min={values.startDate}
            value={values.endDate}
            onChange={(e) => update({ endDate: e.target.value })}
          />
          {!values.allDay && (
            <input
              type="time"
              className={styles["activity-input"]}
              required
              aria-label="End time"
              value={values.endTime}
              onChange={(e) => update({ endTime: e.target.value })}
            />
          )}
        </div>
      </fieldset>

      <label className={styles["activity-field"]}>
        <span className={styles["activity-field__label"]}>Descripción</span>
        <textarea
          className={`${styles["activity-input"]} ${styles["activity-input--area"]}`}
          rows={3}
          placeholder="(Opcional)"
          value={values.description}
          onChange={(e) => update({ description: e.target.value })}
        />
      </label>

      <fieldset className={styles["activity-field"]}>
        <legend className={styles["activity-field__label"]}>Color</legend>
        <div className={styles["activity-colors"]}>
          {EVENT_COLORS.map((c, i) => (
            <label key={c} className={styles["activity-color"]}>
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

      {showCallSection && (
        <fieldset className={styles["activity-field"]}>
          <legend className={styles["activity-field__label"]}>Convocatoria</legend>
          <label className={styles["activity-check"]}>
            <input
              type="checkbox"
              checked={openCall}
              onChange={(e) => {
                setError(null);
                setOpenCall(e.target.checked);
                if (!e.target.checked) setCallDegrees(null);
              }}
            />
            Abrir convocatoria para esta actividad
          </label>
          {openCall && (
            <>
              <p className={styles["activity-form__hint"]}>
                Los laborantes habilitados podrán solicitar participar en la
                actividad mientras la convocatoria esté abierta.
              </p>
              <DegreeMultiselect
                value={callDegrees}
                onChange={(next) => {
                  setError(null);
                  setCallDegrees(next);
                }}
              />
            </>
          )}
        </fieldset>
      )}

      {error && (
        <p role="alert" className={styles["activity-form__error"]}>
          {error}
        </p>
      )}

      <footer className={styles["activity-form__actions"]}>
        <button type="button" className={styles["activity-btn"]} onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className={`${styles["activity-btn"]} ${styles["activity-btn--primary"]}`}>
          Crear
        </button>
      </footer>
    </form>
  );
}