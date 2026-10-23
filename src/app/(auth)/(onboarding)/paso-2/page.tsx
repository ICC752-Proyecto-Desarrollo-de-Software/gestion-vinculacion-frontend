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
import {
  MOCK_DEGREES,
  MOCK_FACULTIES,
  MOCK_FACULTY_NAMES,
  type FacultyAlias,
} from "@/modules/auth/types/degrees.mock";

import styles from "./page.module.css";

/**
 * Paso 2 del onboarding: datos académicos.
 *
 * Guarda en el borrador compartido y avanza al paso 3 solo si los campos
 * son válidos. El select de facultad solo filtra las carreras en la UI: NO
 * se envía al backend, que deriva la facultad de la carrera elegida. El de
 * carrera guarda `id_degree`, el identificador del catálogo que espera
 * `POST /student-staff/profile` (carreras hardcodeadas en `degrees.mock.ts`
 * mientras el backend no exponga un endpoint de degrees).
 */
export default function Paso2Page() {
  const router = useRouter();
  const { draft, updateDraft } = useOnboarding();
  const [errors, setErrors] = useState<FieldErrors>({});

  // Carreras de la facultad seleccionada (catálogo mock).
  const degreeOptions = MOCK_DEGREES.filter(
    (d) => d.faculty_alias === draft.faculty,
  );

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
              // Cambiar la facultad anula la carrera elegida: puede no
              // pertenecer a la nueva facultad.
              updateDraft({
                faculty: e.target.value as FacultyAlias,
                id_degree: undefined,
              });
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
            {MOCK_FACULTIES.map((alias) => (
              <option key={alias} value={alias}>
                {MOCK_FACULTY_NAMES[alias]}
              </option>
            ))}
          </select>
          <FieldError fieldId={FIELD_IDS.faculty} message={errors.faculty} />
        </div>

        <div className={styles.page__field}>
          <label htmlFor={FIELD_IDS.id_degree} className={styles.page__label}>
            Carrera
          </label>
          <select
            id={FIELD_IDS.id_degree}
            required
            value={draft.id_degree != null ? String(draft.id_degree) : ""}
            onChange={(e) => {
              updateDraft({ id_degree: Number(e.target.value) });
              clearError("id_degree");
            }}
            aria-invalid={!!errors.id_degree}
            aria-describedby={
              errors.id_degree ? `${FIELD_IDS.id_degree}-error` : undefined
            }
            className={`${styles.page__select} ${
              errors.id_degree ? styles["page__select--error"] : ""
            }`}
          >
            <option value="" disabled>
              {draft.faculty
                ? "Selecciona tu carrera"
                : "Primero selecciona tu facultad"}
            </option>
            {degreeOptions.map((degree) => (
              <option key={degree.id_degree} value={degree.id_degree}>
                {degree.degree_name}
              </option>
            ))}
          </select>
          <FieldError fieldId={FIELD_IDS.id_degree} message={errors.id_degree} />
        </div>

        <button type="submit" className={styles.page__button}>
          Confirmar
        </button>
      </form>
    </div>
  );
}
