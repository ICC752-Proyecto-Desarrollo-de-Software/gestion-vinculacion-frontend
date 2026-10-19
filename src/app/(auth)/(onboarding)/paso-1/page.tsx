// src/app/(auth)/(onboarding)/paso-1/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/auth/providers/onboarding-provider";
import FieldError from "@/modules/auth/components/FieldError/FieldError";
import {
  FIELD_IDS,
  STEP1_FIELDS,
  validateDraft,
  type FieldErrors,
} from "@/modules/auth/validation";

import styles from "./page.module.css";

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
        <div className={styles.page__field}>
          <label
            htmlFor={FIELD_IDS.full_name}
            className={styles.page__label}
          >
            Nombre completo
          </label>
          <input
            id={FIELD_IDS.full_name}
            type="text"
            placeholder="Juan Pablo"
            required
            value={draft.full_name ?? ""}
            onChange={(e) => {
              updateDraft({ full_name: e.target.value });
              clearError("full_name");
            }}
            aria-invalid={!!errors.full_name}
            aria-describedby={
              errors.full_name ? `${FIELD_IDS.full_name}-error` : undefined
            }
            className={`${styles.page__input} ${
              errors.full_name
                ? styles["page__input--error"]
                : styles["page__input--highlight"]
            }`}
          />
          <FieldError fieldId={FIELD_IDS.full_name} message={errors.full_name}/>
        </div>

        <div className={styles.page__field}>
          <label htmlFor={FIELD_IDS.rut} className={styles.page__label}>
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
            className={`${styles.page__input} ${
              errors.rut ? styles["page__input--error"] : ""
            }`}
          />
          <FieldError fieldId={FIELD_IDS.rut} message={errors.rut}/>
        </div>

        <div className={styles.page__field}>
          <label
            htmlFor={FIELD_IDS.birth_date}
            className={styles.page__label}
          >
            Fecha de nacimiento
          </label>
          <div className={styles["page__input-group"]}>
            <input
              id={FIELD_IDS.birth_date}
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="Día"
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
              className={`${styles.page__input} ${styles["page__input--center"]} ${
                errors.birth_date ? styles["page__input--error"] : ""
              }`}
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="Mes"
              required
              value={draft.birth_month ?? ""}
              onChange={(e) => {
                updateDraft({ birth_month: e.target.value });
                clearError("birth_date");
              }}
              aria-invalid={!!errors.birth_date}
              className={`${styles.page__input} ${styles["page__input--center"]} ${
                errors.birth_date ? styles["page__input--error"] : ""
              }`}
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="Año"
              required
              value={draft.birth_year ?? ""}
              onChange={(e) => {
                updateDraft({ birth_year: e.target.value });
                clearError("birth_date");
              }}
              aria-invalid={!!errors.birth_date}
              className={`${styles.page__input} ${styles["page__input--center"]} ${
                errors.birth_date ? styles["page__input--error"] : ""
              }`}
            />
          </div>
          <FieldError fieldId={FIELD_IDS.birth_date} message={errors.birth_date}/>
        </div>

        <div className={styles.page__field}>
          <label htmlFor={FIELD_IDS.phone} className={styles.page__label}>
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
            className={`${styles.page__input} ${
              errors.phone ? styles["page__input--error"] : ""
            }`}
          />
          <FieldError fieldId={FIELD_IDS.phone} message={errors.phone}/>
        </div>

        <button type="submit" className={styles.page__button}>
          Confirmar
        </button>
      </form>
    </div>
  );
}
