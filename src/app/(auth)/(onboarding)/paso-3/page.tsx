"use client";

import React, { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useOnboarding } from "@/modules/auth/providers/onboarding-provider";
import {
  ALL_FIELDS,
  FIELD_LABELS,
  validateDraft,
} from "@/modules/auth/validation";
import { StudentProfile } from "@/modules/auth/types/student-profile";
import { authApi } from "@/modules/auth/api";

import styles from "./page.module.css";


/** Arma `birth_date` (YYYY-MM-DD) desde las partes guardadas en el paso 1. */
function buildBirthDate(draft: { birth_day?: string; birth_month?: string; birth_year?: string }): string {
  const pad = (v: string) => v.padStart(2, "0");
  return `${draft.birth_year}-${pad(draft.birth_month ?? "")}-${pad(draft.birth_day ?? "")}`;
}

/**
 * Paso 3 del onboarding: documentación y envío final.
 *
 * Al "Finalizar registro" revalida TODO el borrador (pasos 1 y 2), arma el
 * `StudentProfile` completo y lo envía en una sola llamada a
 * `POST /auth/student/profile`. Si algún campo es inválido, muestra la lista
 * de errores y no llama al backend.
 */
export default function OnboardingPaso3() {
  const router = useRouter();
  const { user } = useAuth();
  const { draft, clearDraft } = useOnboarding();
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFinalizar = async () => {
    if (!user) {
      setErrors(["Tu sesión expiró. Vuelve a iniciar sesión."]);
      return;
    }

    // Revalida todo el borrador: si algo quedó inválido o vacío (ej. al volver
    // atrás), ni siquiera se llama al backend.
    const fieldErrors = validateDraft(draft, ALL_FIELDS);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(
        ALL_FIELDS.filter((f) => fieldErrors[f]).map(
          (f) => `${FIELD_LABELS[f]}: ${fieldErrors[f]}`,
        ),
      );
      return;
    }

    const profile: StudentProfile = {
      full_name: draft.full_name!.trim(),
      rut: draft.rut!.trim(),
      birth_date: buildBirthDate(draft),
      phone: draft.phone!.trim(),
      enrollment_number: draft.enrollment_number!.trim(),
      faculty: draft.faculty!,
      career: draft.career!,
    };
    console.log("[onboarding] borrador → perfil a enviar", { draft, profile }); // TEMP: depurar

    setSubmitting(true);
    setErrors([]);
    try {
      const nextStatus = await authApi.createStudentProfile(user, profile);
      clearDraft();

      if (nextStatus === "pendiente" || nextStatus === "rechazado") {
        router.replace("/status");
        return;
      }

      router.replace("/");
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "No se pudo guardar tu perfil."]);
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.page__header}>
        <h2 className={styles.page__title}>Documentación inicial</h2>
        <p className={styles.page__description}>
          Arrastra y suelta tu documento de habilitación o certificado para
          finalizar tu perfil.
        </p>
      </div>

      {/* Área de Drag and Drop */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={styles.page__dropzone}
      >
        <input
          type="file"
          className={styles["page__dropzone-input"]}
          onChange={(e) => e.target.files && setFile(e.target.files[0])}
        />
        <div className={styles["page__dropzone-icon"]}>
          <UploadCloud size={24} />
        </div>
        {file ? (
          <div className={styles["page__file-info"]}>
            <FileText size={18} className={styles["page__file-icon"]} />
            <span>{file.name}</span>
          </div>
        ) : (
          <>
            <p className={styles["page__dropzone-text"]}>
              Arrastra tu archivo aquí o{" "}
              <span className={styles["page__dropzone-link"]}>
                búscalo en tu equipo
              </span>
            </p>
            <p className={styles["page__dropzone-hint"]}>
              PDF, DOCX o imágenes de hasta 10MB
            </p>
          </>
        )}
      </div>

      {errors.length > 0 && (
        <div role="alert" className={styles.page__errors}>
          {errors.map((message) => (
            <p key={message} className={styles["page__error-message"]}>
              {message}
            </p>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={handleFinalizar}
        disabled={submitting}
        className={styles.page__button}
      >
        {submitting ? "Guardando…" : "Finalizar registro"}
      </button>
    </div>
  );
}
