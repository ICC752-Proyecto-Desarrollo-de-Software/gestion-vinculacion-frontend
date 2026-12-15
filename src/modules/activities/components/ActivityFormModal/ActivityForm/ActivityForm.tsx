import { CalendarSlot } from "@/modules/calendar/types/types";
import FieldError from "@/components/ui/FieldError/FieldError";
import { ACTIVITY_TYPES, ACTIVITY_TYPE_LABELS, type ActivityType } from "@/modules/activities/types/activity";
import type { Activity } from "@/modules/activities/types/activity";
import type { ApplicationCallDraft } from "@/modules/application-calls/api";
import type { InvitedTarget } from "@/modules/invitations/api";
import { CallForm } from "@/modules/application-calls/components/CallForm/CallForm";
import Switch from "@/components/ui/Switch/Switch";
import InviteLaborantes from "../InviteLaborantes/InviteLaborantes";
import { EVENT_COLORS } from "@/modules/calendar/lib/colors";
import { pad, parseLocal, toDateInput, toTimeInput } from "@/modules/calendar/lib/date";
import { CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
import styles from "./ActivityForm.module.css";
import shared from "@/styles/shared.module.css";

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
/** Campos del paso 1 con validación inline: presente = inválido. */
type BaseFieldKey = "title" | "activityType" | "endDate" | "payment";
type BaseFieldErrors = Partial<Record<BaseFieldKey, string>>;

/** Orden de aparición en la UI (para enfocar el primer inválido). */
const BASE_FIELD_ORDER: BaseFieldKey[] = ["title", "activityType", "endDate", "payment"];

/** `id` de cada input del paso 1 (enfocado tras un envío inválido). */
const BASE_FIELD_IDS: Record<BaseFieldKey, string> = {
  title: "activity-title",
  activityType: "activity-type",
  endDate: "activity-end-date",
  payment: "activity-payment",
};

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

function initialValues(slot?: CalendarSlot, activity?: Activity): FormValues {
  if (activity) {
    const allDay = !activity.start.includes("T");
    const start = parseLocal(activity.start);
    const end = activity.end
      ? parseLocal(activity.end)
      : new Date(start.getTime() + 60 * 60000);

    return {
      title: activity.title,
      description: activity.description ?? "",
      allDay,
      startDate: toDateInput(start),
      startTime: toTimeInput(start),
      endDate: toDateInput(end),
      endTime: toTimeInput(end),
      color: activity.color ?? EVENT_COLORS[0]!,
      payment:
        activity.hourlyPayment != null ? String(activity.hourlyPayment) : "",
      activityType: activity.activityType ?? "",
    };
  }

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
  activity,
  onSubmit,
  showCallSection = false,
  onStepChange,
  onCancel,
}: {
  /**
   * Id del <form>. El botón «Guardar» vive en el footer fijo del Modal (fuera
   * del <form>) y se enlaza con `<button type="submit" form={id}>`.
   */
  id: string;
  slot?: CalendarSlot;
  /** Si viene, el formulario entra en modo edición y conserva el id. */
  activity?: Activity;
  /**
   * Entrega la actividad y, si el usuario lo pidió, la intención de
   * convocatoria y los `staff_ids` de los laborantes invitados en el paso 1.
   */
  onSubmit: (
    event: Activity,
    call?: ApplicationCallDraft,
    staffIds?: number[],
  ) => void | Promise<void>;
  /** Muestra el bloque «Convocatoria» (solo coordinador). */
  showCallSection?: boolean;
  onStepChange?: (step: number) => void;
  /**
   * Botón «Cancelar» en el footer. Solo cuando el form no vive en el modal
   * de alta (hoy: edición en la hoja apilada `ActivityEditSheet`): el modal
   * ya aporta su propio cierre (×).
   */
  onCancel?: () => void;
}) {
  const isEditing = Boolean(activity);
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(slot, activity),
  );
  const [error, setError] = useState<string | null>(null);
  /** Errores inline del paso 1 (bajo cada input). */
  const [fieldErrors, setFieldErrors] = useState<BaseFieldErrors>({});
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [step, setStep] = useState(0);
  /** Bloqueo síncrono del envío: un doble clic no alcanza dos POST/PATCH. */
  const submitLock = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  // Convocatoria (solo coordinador): `null` en `callDegrees` = todas las carreras.
  const [openCall, setOpenCall] = useState(false);
  const [callDegrees, setCallDegrees] = useState<number[] | null>(null);

  // Invitados del paso «Invitar laborantes». Vive en el formulario (no en
  // InviteLaborantes) porque ese paso se desmonta al navegar entre pasos.
  const [invited, setInvited] = useState<InvitedTarget[]>([]);

  const showCallFlow = showCallSection && !isEditing;
  const totalSteps = showCallFlow ? 3 : 1;

  useEffect(() => {
    setStep(0);
  }, [showCallSection]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [error]);

  const update = (patch: Partial<FormValues>) => {
    setError(null);
    // Borra el error del campo mientras el usuario lo corrige (como el onboarding).
    setFieldErrors((prev) => {
      const touched = (Object.keys(patch) as BaseFieldKey[]).filter((key) => prev[key]);
      if (touched.length === 0) return prev;
      const next = { ...prev };
      for (const key of touched) delete next[key];
      return next;
    });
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

  /** Valida el paso 1 completo y devuelve *todos* los errores, no solo el primero. */
  const validateBaseStep = (): BaseFieldErrors => {
    const errors: BaseFieldErrors = {};
    const title = values.title.trim();
    const activityType = values.activityType;
    if (!title) errors.title = "Añade un título a la actividad.";
    if (!activityType) errors.activityType = "Selecciona un tipo de actividad.";
    if (parsePayment(values.payment) === null) {
      errors.payment = "Ingresa un pago por hora igual o mayor a 0.";
    }
    if (values.allDay) {
      if (values.endDate < values.startDate) {
        errors.endDate = "La fecha de término no puede ser anterior a la de inicio.";
      }
    } else if (`${values.endDate}T${values.endTime}` <= `${values.startDate}T${values.startTime}`) {
      errors.endDate = "La fecha de término debe ser posterior a la de inicio.";
    }
    return errors;
  };

  /** Muestra los errores inline y mueve el foco al primer campo inválido. */
  const reportBaseErrors = (errors: BaseFieldErrors) => {
    setFieldErrors(errors);
    const first = BASE_FIELD_ORDER.find((key) => errors[key]);
    if (first) document.getElementById(BASE_FIELD_IDS[first])?.focus();
  };

  const handleNextStep = () => {
    if (!showCallFlow) {
      void handleSubmit({ preventDefault: () => undefined } as FormEvent<HTMLFormElement>);
      return;
    }

    if (step === 0) {
      const errors = validateBaseStep();
      if (Object.keys(errors).length > 0) {
        reportBaseErrors(errors);
        return;
      }
      setFieldErrors({});
      setError(null);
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

    if (showCallFlow && step < totalSteps - 1) {
      void handleNextStep();
      return;
    }

    void handleSubmit();
  };

  const handleSubmit = async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (submitLock.current) return;

    if (showCallFlow && step < totalSteps - 1) {
      handleNextStep();
      return;
    }

    // Mismas reglas que el paso 1, ahora como errores inline por campo.
    const baseErrors = validateBaseStep();
    if (Object.keys(baseErrors).length > 0) {
      reportBaseErrors(baseErrors);
      return;
    }
    setFieldErrors({});

    const v = values;
    const title = v.title.trim();
    const activityType = v.activityType;
    const payment = parsePayment(v.payment);
    // Los tres casos ya quedaron reportados como errores inline arriba.
    if (!title || !activityType || payment === null) return;

    if (showCallFlow && step === 2 && openCall && callDegrees !== null && callDegrees.length === 0) {
      setError("Selecciona al menos una carrera o marca «Todas las carreras».");
      return;
    }

    const common = {
      ...activity,
      id:
        activity?.id ??
        `activity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      description: v.description.trim() || undefined,
      color: v.color,
      activityType,
      hourlyPayment: payment,
    };
    const payload: Activity = v.allDay
      ? { ...common, start: v.startDate, end: v.endDate !== v.startDate ? v.endDate : undefined }
      : { ...common, start: `${v.startDate}T${v.startTime}`, end: `${v.endDate}T${v.endTime}` };

    // Solo los invitados con `staff_id` resuelto; el backend los valida igual.
    const staffIds = invited
      .map((target) => target.staffId)
      .filter((staffId): staffId is number => typeof staffId === "number");

    submitLock.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(
        payload,
        showCallFlow && step === 2 && openCall ? { degreeIds: callDegrees ?? [] } : undefined,
        staffIds.length > 0 ? staffIds : undefined,
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar la actividad.",
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const activityStartDateTime = values.allDay
    ? `${values.startDate}T00:00`
    : `${values.startDate}T${values.startTime}`;

  const activityEndDateTime = values.allDay
    ? `${values.endDate}T23:59`
    : `${values.endDate}T${values.endTime}`;

  const showBaseFields = !showCallFlow || step === 0;
  const showInvitations = showCallFlow && step === 1;
  const showCallForm = showCallFlow && step === 2;

  return (
    <form
      id={id}
      className={styles["activity-form"]}
      noValidate
      aria-busy={submitting}
      onSubmit={(e) => void handleSubmit(e)}
      onKeyDown={handleFormKeyDown}
    >
      {showBaseFields && (
        <>
          <label className={`${shared.field} ${styles.field__title}`}>
            <span className={shared["field__label"]}>Título</span>
            <input
              data-autofocus
              id={BASE_FIELD_IDS.title}
              className={`${shared.input} ${fieldErrors.title ? shared["input--error"] : ""}`}
              required
              maxLength={120}
              placeholder="Ingresa el título de la actividad"
              value={values.title}
              disabled={submitting}
              aria-invalid={!!fieldErrors.title}
              aria-describedby={fieldErrors.title ? `${BASE_FIELD_IDS.title}-error` : undefined}
              onChange={(e) => update({ title: e.target.value })}
            />
            <FieldError fieldId={BASE_FIELD_IDS.title} message={fieldErrors.title} />
          </label>

          <label className={shared.field}>
            <span className={shared["field__label"]}>Tipo de actividad</span>
            <select
              id={BASE_FIELD_IDS.activityType}
              className={`${shared.input} ${fieldErrors.activityType ? shared["input--error"] : ""}`}
              required
              aria-label="Tipo de actividad"
              value={values.activityType}
              disabled={submitting}
              aria-invalid={!!fieldErrors.activityType}
              aria-describedby={
                fieldErrors.activityType ? `${BASE_FIELD_IDS.activityType}-error` : undefined
              }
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
            <FieldError fieldId={BASE_FIELD_IDS.activityType} message={fieldErrors.activityType} />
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
                disabled={submitting}
                onChange={(e) => update({ startDate: e.target.value })}
              />
              {!values.allDay && (
                <input
                  type="time"
                  className={shared.input}
                  required
                  aria-label="Start time"
                  value={values.startTime}
                  disabled={submitting}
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
                id={BASE_FIELD_IDS.endDate}
                className={`${shared.input} ${fieldErrors.endDate ? shared["input--error"] : ""}`}
                required
                aria-label="End date"
                min={values.startDate}
                value={values.endDate}
                disabled={submitting}
                aria-invalid={!!fieldErrors.endDate}
                aria-describedby={
                  fieldErrors.endDate ? `${BASE_FIELD_IDS.endDate}-error` : undefined
                }
                onChange={(e) => update({ endDate: e.target.value })}
              />
              {!values.allDay && (
                <input
                  type="time"
                  className={shared.input}
                  required
                  aria-label="End time"
                  value={values.endTime}
                  disabled={submitting}
                  onChange={(e) => update({ endTime: e.target.value })}
                />
              )}
            </div>
            <FieldError fieldId={BASE_FIELD_IDS.endDate} message={fieldErrors.endDate} />
          </fieldset>

          <div className={styles["activity-toggle"]}>
            <span className={styles["activity-toggle__label"]} id="allday-label">
              Todo el día
            </span>
            <Switch 
              checked={values.allDay} 
              onToggle={(isChecked) => update({ allDay: isChecked })}
              disabled={submitting}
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
              disabled={submitting}
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>

          <label className={shared.field}>
            <span className={shared["field__label"]}>Pago por hora</span>
            <input
              type="number"
              id={BASE_FIELD_IDS.payment}
              className={`${shared.input} ${fieldErrors.payment ? shared["input--error"] : ""}`}
              required
              min={1}
              step={1}
              inputMode="numeric"
              aria-label="Pago por hora"
              placeholder="Ej: 5000"
              value={values.payment}
              disabled={submitting}
              aria-invalid={!!fieldErrors.payment}
              aria-describedby={fieldErrors.payment ? `${BASE_FIELD_IDS.payment}-error` : undefined}
              onChange={(e) => update({ payment: e.target.value })}
            />
            <FieldError fieldId={BASE_FIELD_IDS.payment} message={fieldErrors.payment} />
          </label>

          {!isEditing && (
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
                    disabled={submitting}
                    onChange={() => update({ color: c })}
                  />
                  <span style={{ background: c, "--swatch": c } as CSSProperties} />
                </label>
              ))}
              </div>
            </fieldset>
          )}
        </>
      )}

      {showInvitations && (
        <InviteLaborantes
          startDateTime={activityStartDateTime}
          endDateTime={activityEndDateTime}
          invited={invited}
          onInvitedChange={setInvited}
        />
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

      <div className={styles["activity-form__footer"]}>
        {step > 0 && (
          <button
            type="button"
            className={shared["btn-secondary"]}
            disabled={submitting}
            onClick={() => setStep((prev) => prev - 1)}
          >
            Atrás
          </button>
        )}

        {onCancel && (
          <button
            type="button"
            className={shared["btn-secondary"]}
            disabled={submitting}
            onClick={onCancel}
          >
            Cancelar
          </button>
        )}

        {showCallFlow && step < totalSteps - 1 ? (
          <button
            type="button"
            className={shared["btn-primary"]}
            disabled={submitting}
            onClick={handleNextStep}
          >
            Continuar
          </button>
        ) : (
          <button
            type="button"
            className={shared["btn-primary"]}
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            {submitting
              ? "Guardando…"
              : isEditing
                ? "Guardar cambios"
                : "Guardar actividad"}
          </button>
        )}
      </div>
    </form>
  );
}
