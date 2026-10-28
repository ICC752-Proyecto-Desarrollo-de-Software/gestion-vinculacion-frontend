"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useOnboarding } from "@/modules/student-staff/providers/onboarding-provider";
import FieldError from "@/modules/student-staff/components/FieldError/FieldError";
import {
  FIELD_IDS,
  STEP2_FIELDS,
  validateDraft,
  type FieldErrors,
} from "@/modules/student-staff/validation";
import { academicApi, type Degree, type Faculty } from "@/modules/academics/api";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Estado de la carga del catálogo académico. */
type CatalogState = "loading" | "ready" | "error";

/**
 * Paso 2 del onboarding: datos académicos.
 *
 * El catálogo (facultades y carreras) se carga al montar desde
 * `GET /academic/faculties` y `GET /academic/degrees`. El select de
 * facultad solo filtra las carreras en la UI: NO se envía al backend, que
 * deriva la facultad de la carrera elegida. El de carrera guarda
 * `id_degree`, el identificador del catálogo que espera
 * `POST /student-staff/profile`.
 *
 * Guarda en el borrador compartido y avanza al paso 3 solo si los campos
 * son válidos.
 */
export default function Paso2Page() {
  const router = useRouter();
  const { user } = useAuth();
  const { draft, updateDraft } = useOnboarding();
  const [errors, setErrors] = useState<FieldErrors>({});

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [degrees, setDegrees] = useState<Degree[]>([]);
  const [catalog, setCatalog] = useState<CatalogState>("loading");

  const loadCatalog = useCallback(async () => {
    if (!user) return;
    setCatalog("loading");
    try {
      const [facultyList, degreeList] = await Promise.all([
        academicApi.listFaculties(user),
        academicApi.listDegrees(user),
      ]);
      setFaculties(facultyList);
      setDegrees(degreeList);
      setCatalog("ready");
    } catch (err) {
      console.warn("[onboarding] no se pudo cargar el catálogo académico", err);
      setCatalog("error");
    }
  }, [user]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Carreras de la facultad seleccionada.
  const degreeOptions = degrees.filter((d) => d.id_faculty === draft.faculty_id);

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

  const facultyPlaceholder =
    catalog === "loading"
      ? "Cargando catálogo…"
      : catalog === "error"
        ? "Catálogo no disponible"
        : "Selecciona tu facultad";

  const degreePlaceholder =
    catalog === "error"
      ? "Catálogo no disponible"
      : catalog === "loading"
        ? "Cargando catálogo…"
        : draft.faculty_id
          ? "Selecciona tu carrera"
          : "Primero selecciona tu facultad";

  return (
    <div className={styles.page}>
      <div className={styles.page__header}>
        <h2 className={styles.page__title}>Crea tu cuenta</h2>
        <p className={styles.page__description}>
          Completa el formulario con tus datos personales y académicos para
          crear tu perfil de Laborante.
        </p>
      </div>

      {catalog === "error" && (
        <div role="alert" className={styles["page__catalog-error"]}>
          <p className={styles["page__catalog-error-text"]}>
            No se pudo cargar el catálogo de facultades y carreras.
          </p>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className={styles["page__catalog-retry"]}
          >
            Reintentar
          </button>
        </div>
      )}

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
            disabled={catalog !== "ready"}
            value={draft.faculty_id != null ? String(draft.faculty_id) : ""}
            onChange={(e) => {
              // Cambiar la facultad anula la carrera elegida: puede no
              // pertenecer a la nueva facultad.
              updateDraft({
                faculty_id: Number(e.target.value),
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
              {facultyPlaceholder}
            </option>
            {faculties.map((faculty) => (
              <option key={faculty.id_faculty} value={faculty.id_faculty}>
                {faculty.faculty_name}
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
            disabled={catalog !== "ready"}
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
              {degreePlaceholder}
            </option>
            {degreeOptions.map((degree) => (
              <option key={degree.id_degree} value={degree.id_degree}>
                {degree.degree_name}
              </option>
            ))}
          </select>
          <FieldError fieldId={FIELD_IDS.id_degree} message={errors.id_degree} />
        </div>

        <button
          type="submit"
          disabled={catalog === "loading"}
          className={`${styles["page__button"]} ${shared["btn-primary"]}`}
        >
          {catalog === "loading" ? "Cargando catálogo…" : "Confirmar"}
        </button>
      </form>
    </div>
  );
}
