"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/auth/providers/onboarding-provider";
import FieldError from "@/modules/auth/components/FieldError/FieldError";
import {
  FIELD_IDS,
  STEP2_FIELDS,
  validateDraft,
  type FieldErrors,
} from "@/modules/auth/validation";

import styles from "./page.module.css";

/**
 * Paso 2 del onboarding: datos académicos.
 *
 * Guarda en el borrador compartido y avanza al paso 3 solo si los campos
 * son válidos. El `value` de cada opción es el texto completo: el backend
 * espera la facultad/carrera como string legible (ej. "Facultad de Ingeniería y Ciencias").
 */
export default function Paso2Page() {
  const router = useRouter();
  const { draft, updateDraft } = useOnboarding();
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors = validateDraft(draft, STEP2_FIELDS);
    setErrors(nextErrors);

    // No avanzar mientras haya campos inválidos; enfoca el primero.
    const firstInvalid = STEP2_FIELDS.find((f) => nextErrors[f]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    router.push("/paso-3");
  };

  /** Borra el error del campo mientras el usuario escribe. */
  const clearError = (field: (typeof STEP2_FIELDS)[number]) =>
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
        <div className={styles.page__field}>
          <label
            htmlFor={FIELD_IDS.enrollment_number}
            className={styles.page__label}
          >
            Número de matrícula
          </label>
          <input
            id={FIELD_IDS.enrollment_number}
            type="text"
            placeholder="202312345-1"
            required
            value={draft.enrollment_number ?? ""}
            onChange={(e) => {
              updateDraft({ enrollment_number: e.target.value });
              clearError("enrollment_number");
            }}
            aria-invalid={!!errors.enrollment_number}
            aria-describedby={
              errors.enrollment_number
                ? `${FIELD_IDS.enrollment_number}-error`
                : undefined
            }
            className={`${styles.page__input} ${
              errors.enrollment_number ? styles["page__input--error"] : ""
            }`}
          />
          <FieldError
            fieldId={FIELD_IDS.enrollment_number}
            message={errors.enrollment_number}
          />
        </div>

        <div className={styles.page__field}>
          <label htmlFor={FIELD_IDS.faculty} className={styles.page__label}>
            Facultad
          </label>
          <select
            id={FIELD_IDS.faculty}
            required
            value={draft.faculty ?? ""}
            onChange={(e) => {
              updateDraft({ faculty: e.target.value });
              clearError("faculty");
            }}
            aria-invalid={!!errors.faculty}
            aria-describedby={
              errors.faculty ? `${FIELD_IDS.faculty}-error` : undefined
            }
            className={`${styles.page__select} ${
              errors.faculty ? styles["page__select--error"] : ""
            }`}
          >
            <option value="" disabled>
              Selecciona tu facultad
            </option>
            <option value="Facultad de Ingeniería y Ciencias">
              Facultad de Ingeniería y Ciencias
            </option>
            <option value="Facultad de Medicina">Facultad de Medicina</option>
          </select>
          <FieldError fieldId={FIELD_IDS.faculty} message={errors.faculty} />
        </div>

        <div className={styles.page__field}>
          <label htmlFor={FIELD_IDS.career} className={styles.page__label}>
            Carrera
          </label>
          <select
            id={FIELD_IDS.career}
            required
            value={draft.career ?? ""}
            onChange={(e) => {
              updateDraft({ career: e.target.value });
              clearError("career");
            }}
            aria-invalid={!!errors.career}
            aria-describedby={
              errors.career ? `${FIELD_IDS.career}-error` : undefined
            }
            className={`${styles.page__select} ${
              errors.career ? styles["page__select--error"] : ""
            }`}
          >
            <option value="" disabled>
              Selecciona tu carrera
            </option>
            <option value="Ingeniería Civil Informática">
              Ingeniería Civil Informática
            </option>
            <option value="Ingeniería en Ejecución en Computación">
              Ingeniería en Ejecución en Computación
            </option>
          </select>
          <FieldError fieldId={FIELD_IDS.career} message={errors.career} />
        </div>

        <button type="submit" className={styles.page__button}>
          Confirmar
        </button>
      </form>
    </div>
  );
}
