// src/app/(auth)/(onboarding)/paso-1/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/student-staff/providers/onboarding-provider";
import FieldError from "@/modules/student-staff/components/FieldError/FieldError";
import {
  FIELD_IDS,
  STEP1_FIELDS,
  validateDraft,
  type FieldErrors,
} from "@/modules/student-staff/validation";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Etiquetas de los meses (el value del option sigue siendo 1–12). */
const MONTH_LABELS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/** Rango de años de nacimiento ofrecidos (más reciente primero). */
const MIN_BIRTH_YEAR = 1927;
const YEAR_OPTIONS = Array.from(
  { length: new Date().getFullYear() - MIN_BIRTH_YEAR + 1 },
  (_, i) => new Date().getFullYear() - i,
);

/**
 * Días de un mes según el calendario real (28/29, 30 o 31).
 *
 * Con mes sin elegir devuelve 31; con mes pero sin año usa 2000
 * (bisiesto) para mantener disponible el 29 de febrero.
 */
function daysInMonth(month: number, year: number): number {
  if (!month) return 31;
  return new Date(year || 2000, month, 0).getDate();
}

/**
 * Paso 1 del onboarding: datos personales.
 *
 * Guarda en el borrador compartido (paso 1 → 2 → 3) y avanza al paso 2
 * solo si todos los campos del paso son válidos. Los errores se muestran
 * inline bajo cada campo y el foco salta al primer inválido.
 */
export default function Paso1Page() {
  const router = useRouter();
  const { draft, updateDraft } = useOnboarding();
  const [errors, setErrors] = useState<FieldErrors>({});

  // Días ofrecidos por el select, según mes y año elegidos.
  const maxDay = daysInMonth(
    Number(draft.birth_month) || 0,
    Number(draft.birth_year) || 0,
  );

  /**
   * Cambia mes o año y descarta el día elegido si ya no existe
   * (ej. 31 → febrero). El usuario debe reseleccionarlo.
   */
  const updateMonthOrYear = (patch: { birth_month?: string; birth_year?: string }) => {
    const month = Number(patch.birth_month ?? draft.birth_month) || 0;
    const year = Number(patch.birth_year ?? draft.birth_year) || 0;
    const day = Number(draft.birth_day) || 0;
    updateDraft({
      ...patch,
      birth_day: day > daysInMonth(month, year) ? "" : draft.birth_day,
    });
    clearError("birth_date");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors = validateDraft(draft, STEP1_FIELDS);
    setErrors(nextErrors);

    // No avanzar mientras haya campos inválidos; enfoca el primero.
    const firstInvalid = STEP1_FIELDS.find((f) => nextErrors[f]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    router.push("/paso-2");
  };

  /** Borra el error del campo mientras el usuario escribe. */
  const clearError = (field: (typeof STEP1_FIELDS)[number]) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  return (
    <div className={styles.page}>
      <div className={styles.page__header}>
        <h2 className={styles.page__title}>Crea tu cuenta</h2>
        <p className={styles.page__description}>
          Completa el formulario con tus datos personales y académicos para
          crear tu perfil de Laborante.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className={styles.page__form}>
        <div className={shared.field}>
          <label htmlFor={FIELD_IDS.rut} className={shared["field__label"]}>
            Rut
          </label>
          <input
            id={FIELD_IDS.rut}
            type="text"
            placeholder="98765432-1"
            required
            value={draft.rut ?? ""}
            onChange={(e) => {
              updateDraft({ rut: e.target.value });
              clearError("rut");
            }}
            aria-invalid={!!errors.rut}
            aria-describedby={
              errors.rut ? `${FIELD_IDS.rut}-error` : undefined
            }
            className={`${shared.input} ${
              errors.rut ? shared["input--error"] : ""
            }`}
          />
          <FieldError fieldId={FIELD_IDS.rut} message={errors.rut}/>
        </div>

        <div className={shared.field}>
          <label
            htmlFor={FIELD_IDS.birth_date}
            className={shared["field__label"]}
          >
            Fecha de nacimiento
          </label>
          <div className={styles["page__input-group"]}>
            <select
              id={FIELD_IDS.birth_date}
              required
              value={draft.birth_day ?? ""}
              onChange={(e) => {
                updateDraft({ birth_day: e.target.value });
                clearError("birth_date");
              }}
              aria-invalid={!!errors.birth_date}
              aria-describedby={
                errors.birth_date ? `${FIELD_IDS.birth_date}-error` : undefined
              }
              className={`${shared.input} ${errors.birth_date ? shared["input--error"] : ""}`}
            >
              <option value="" disabled>
                Día
              </option>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Mes de nacimiento"
              required
              value={draft.birth_month ?? ""}
              onChange={(e) => updateMonthOrYear({ birth_month: e.target.value })}
              aria-invalid={!!errors.birth_date}
              aria-describedby={
                errors.birth_date ? `${FIELD_IDS.birth_date}-error` : undefined
              }
              className={`${shared.input} ${errors.birth_date ? shared["input--error"] : ""}`}
            >
              <option value="" disabled>
                Mes
              </option>
              {MONTH_LABELS.map((label, i) => (
                <option key={label} value={i + 1}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Año de nacimiento"
              required
              value={draft.birth_year ?? ""}
              onChange={(e) => updateMonthOrYear({ birth_year: e.target.value })}
              aria-invalid={!!errors.birth_date}
              aria-describedby={
                errors.birth_date ? `${FIELD_IDS.birth_date}-error` : undefined
              }
              className={`${shared.input} ${errors.birth_date ? shared["input--error"] : ""}`}
            >
              <option value="" disabled>
                Año
              </option>
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <FieldError fieldId={FIELD_IDS.birth_date} message={errors.birth_date}/>
        </div>

        <div className={shared.field}>
          <label htmlFor={FIELD_IDS.phone} className={shared["field__label"]}>
            Número de teléfono
          </label>
          <input
            id={FIELD_IDS.phone}
            type="tel"
            placeholder="+56 987654321"
            required
            value={draft.phone ?? ""}
            onChange={(e) => {
              updateDraft({ phone: e.target.value });
              clearError("phone");
            }}
            aria-invalid={!!errors.phone}
            aria-describedby={
              errors.phone ? `${FIELD_IDS.phone}-error` : undefined
            }
            className={`${shared.input} ${
              errors.phone ? shared["input--error"] : ""
            }`}
          />
          <FieldError fieldId={FIELD_IDS.phone} message={errors.phone}/>
        </div>

        <button type="submit" className={`${styles["page__button"]} ${shared["btn-primary"]}`}>
          Confirmar
        </button>
      </form>
    </div>
  );
}
