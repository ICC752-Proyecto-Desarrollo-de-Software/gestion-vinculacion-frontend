import { CalendarSlot } from "@/modules/calendar/types/types";
import { ACTIVITY_TYPES, ACTIVITY_TYPE_LABELS, type ActivityType } from "@/modules/activities/types/activity";
import type { Activity } from "@/modules/activities/types/activity";
import type { ApplicationCallDraft } from "@/modules/application-calls/api";
import { CallForm } from "../CallForm/CallForm";
import InviteLaborantes from "../InviteLaborantes/InviteLaborantes";
import { EVENT_COLORS } from "@/modules/calendar/lib/colors";
import { pad, toDateInput, toTimeInput } from "@/modules/calendar/lib/date";
import { CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
import styles from "./ActivityForm.module.css";
import shared from "@/styles/shared.module.css";
import Switch from "@/components/ui/Switch/Switch";

interface FormValues {
  title: string;
  description: string;
  allDay: boolean;
  startDate: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endDate: string;
  endTime: string;
  color: string;
  /** Pago por hora en CLP, crudo del input (`""` = sin informar). */
  payment: string;
  /** "" = sin seleccionar (obligatorio antes de enviar). */
  activityType: ActivityType | "";
}

/**
 * Parsea el pago por hora del formulario.
 * Acepta separadores de miles chilenos ("5.000") y devuelve `null` si el valor
 * no es un número finito mayor o igual a 0.
 */
function parsePayment(raw: string): number | null {
  const normalized = raw.trim().replace(/\./g, "").replace(",", ".");
  if (!normalized) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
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
    payment: "",
    activityType: "",
  };
}

export function ActivityForm({
  id,
  slot,
  onSubmit,
  showCallSection = false,
  onStepChange,
}: {
  /**
   * Id del <form>. El botón «Guardar» vive en el footer fijo del Modal (fuera
   * del <form>) y se enlaza con `<button type="submit" form={id}>`.
   */
  id: string;
  slot?: CalendarSlot;
  /** Entrega la actividad y, si el usuario lo pidió, la intención de convocatoria. */
  onSubmit: (event: Activity, call?: ApplicationCallDraft) => void;
  /** Muestra el bloque «Abrir convocatoria» (solo coordinador). */
  showCallSection?: boolean;
  onStepChange?: (step: number) => void;
}) {
  const [values, setValues] = useState<FormValues>(() => initialValues(slot));
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  // Convocatoria (solo coordinador): `null` en `callDegrees` = todas las carreras.
  const [openCall, setOpenCall] = useState(false);
  const [callDegrees, setCallDegrees] = useState<number[] | null>(null);

  const totalSteps = showCallSection ? 3 : 1;

  useEffect(() => {
    setStep(0);
  }, [showCallSection]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [error]);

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

  const validateBaseStep = () => {
    const title = values.title.trim();
    const activityType = values.activityType;
    if (!title) {
      setError("Añade un título a la actividad.");
      return false;
    }
    if (!activityType) {
      setError("Selecciona un tipo de actividad.");
      return false;
    }
    if (parsePayment(values.payment) === null) {
      setError("Ingresa un pago por hora igual o mayor a 0.");
      return false;
    }
    if (values.allDay) {
      if (values.endDate < values.startDate) {
        setError("La fecha de término no puede ser anterior a la de inicio.");
        return false;
      }
    } else if (`${values.endDate}T${values.endTime}` <= `${values.startDate}T${values.startTime}`) {
      setError("La fecha de término debe ser posterior a la de inicio.");
      return false;
    }
    setError(null);
    return true;
  };

  const handleNextStep = () => {
    if (!showCallSection) {
      handleSubmit({ preventDefault: () => undefined } as FormEvent<HTMLFormElement>);
      return;
    }

    if (step === 0) {
      if (!validateBaseStep()) return;
      setStep(1);
      return;
    }

    if (step === 1) {
      setStep(2);
    }
  };

  const handleFormKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter") return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.tagName === "TEXTAREA" || target.closest("textarea")) return;
    event.preventDefault();

    if (showCallSection && step < totalSteps - 1) {
      handleNextStep();
      return;
    }

    handleSubmit();
  };

  const handleSubmit = (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (showCallSection && step < totalSteps - 1) {
      handleNextStep();
      return;
    }

    const v = values;
    const title = v.title.trim();
    const activityType = v.activityType;
    if (!title) return setError("Add a title for the activity.");
    if (!activityType) return setError("Selecciona un tipo de actividad.");

    const payment = parsePayment(v.payment);
    if (payment === null) return setError("Ingresa un pago por hora mayor a 0.");

    if (v.allDay) {
      if (v.endDate < v.startDate) return setError("The end date can't be before the start date.");
    } else if (`${v.endDate}T${v.endTime}` <= `${v.startDate}T${v.startTime}`) {
      return setError("The end has to be after the start.");
    }

    if (showCallSection && step === 2 && openCall && callDegrees !== null && callDegrees.length === 0) {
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
      hourlyPayment: payment,
    };
    const activity: Activity = v.allDay
      ? { ...common, start: v.startDate, end: v.endDate !== v.startDate ? v.endDate : undefined }
      : { ...common, start: `${v.startDate}T${v.startTime}`, end: `${v.endDate}T${v.endTime}` };

    onSubmit(
      activity,
      showCallSection && step === 2 && openCall ? { degreeIds: callDegrees ?? [] } : undefined,
    );
  };

  const activityStartDateTime = values.allDay
    ? `${values.startDate}T00:00`
    : `${values.startDate}T${values.startTime}`;

  const activityEndDateTime = values.allDay
    ? `${values.endDate}T23:59`
    : `${values.endDate}T${values.endTime}`;

  const showBaseFields = !showCallSection || step === 0;
  const showInvitations = showCallSection && step === 1;
  const showCallForm = showCallSection && step === 2;

  return (
    <form
      id={id}
      className={styles["activity-form"]}
      onSubmit={(e) => handleSubmit(e)}
      onKeyDown={handleFormKeyDown}
    >
      {showBaseFields && (
        <>
          <label className={`${shared.field} ${styles.field__title}`}>
            <span className={shared["field__label"]}>Título</span>
            <input
              data-autofocus
              className={shared.input}
              required
              maxLength={120}
              placeholder="Ingresa el título de la actividad"
              value={values.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>

          <label className={shared.field}>
            <span className={shared["field__label"]}>Tipo de actividad</span>
            <select
              className={shared.input}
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

          <fieldset className={shared.field}>
            <span className={shared["field__label"]}>Comienza</span>
            <div className={`${styles["activity-row"]}${values.allDay ? ` ${styles["activity-row--date-only"]}` : ""}`}>
              <input
                type="date"
                className={shared.input}
                required
                aria-label="Start date"
                value={values.startDate}
                onChange={(e) => update({ startDate: e.target.value })}
              />
              {!values.allDay && (
                <input
                  type="time"
                  className={shared.input}
                  required
                  aria-label="Start time"
                  value={values.startTime}
                  onChange={(e) => update({ startTime: e.target.value })}
                />
              )}
            </div>
          </fieldset>

          <fieldset className={shared.field}>
            <span className={shared["field__label"]}>Termina</span>
            <div className={`${styles["activity-row"]}${values.allDay ? ` ${styles["activity-row--date-only"]}` : ""}`}>
              <input
                type="date"
                className={shared.input}
                required
                aria-label="End date"
                min={values.startDate}
                value={values.endDate}
                onChange={(e) => update({ endDate: e.target.value })}
              />
              {!values.allDay && (
                <input
                  type="time"
                  className={shared.input}
                  required
                  aria-label="End time"
                  value={values.endTime}
                  onChange={(e) => update({ endTime: e.target.value })}
                />
              )}
            </div>
          </fieldset>

          <div className={styles["activity-toggle"]}>
            <span className={styles["activity-toggle__label"]} id="allday-label">
              Todo el día
            </span>
            <Switch 
              checked={values.allDay} 
              onToggle={(isChecked) => update({ allDay: isChecked })}
              aria-labelledby="allday-label" 
            />
          </div>

          <label className={shared.field}>
            <span className={shared["field__label"]}>Descripción</span>
            <textarea
              className={`${shared.input} ${shared["input--area"]}`}
              rows={3}
              placeholder="(Opcional)"
              value={values.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>

          <label className={shared.field}>
            <span className={shared["field__label"]}>Pago por hora</span>
            <input
              type="number"
              className={shared.input}
              required
              min={1}
              step={1}
              inputMode="numeric"
              aria-label="Pago por hora"
              placeholder="Ej: 5000"
              value={values.payment}
              onChange={(e) => update({ payment: e.target.value })}
            />
          </label>

          <fieldset className={shared.field}>
            <legend className={shared["field__label"]}>Color</legend>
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
        </>
      )}

      {showInvitations && (
        <InviteLaborantes startDateTime={activityStartDateTime} endDateTime={activityEndDateTime} />
      )}

      {showCallForm && (
        <CallForm
          open={openCall}
          value={callDegrees}
          onToggleOpen={setOpenCall}
          onChange={setCallDegrees}
        />
      )}

      {error && (
        <p ref={errorRef} role="alert" className={styles["activity-form__error"]}>
          {error}
        </p>
      )}

      {showCallSection && (
        <div className={styles["activity-form__footer"]}>
          {step > 0 && (
            <button type="button" className={shared["btn-secondary"]} onClick={() => setStep((prev) => prev - 1)}>
              Atrás
            </button>
          )}

          {step < totalSteps - 1 ? (
            <button type="button" className={shared["btn-primary"]} onClick={handleNextStep}>
              Continuar
            </button>
          ) : (
            <button type="button" className={shared["btn-primary"]} onClick={() => handleSubmit()}>
              Guardar actividad
            </button>
          )}
        </div>
      )}
    </form>
  );
}
