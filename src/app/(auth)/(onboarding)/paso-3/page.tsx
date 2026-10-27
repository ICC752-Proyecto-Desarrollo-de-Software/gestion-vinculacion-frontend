"use client";

import React, { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useOnboarding } from "@/modules/student-staff/providers/onboarding-provider";
import {
  ALL_FIELDS,
  FIELD_LABELS,
  validateDraft,
} from "@/modules/student-staff/validation";
import { StaffProfileCreate } from "@/modules/student-staff/types/student-profile";
import { studentStaffApi } from "@/modules/student-staff/api";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";
import { routeForStaffStatus } from "@/modules/auth/staff-routes";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Arma `birth_date` (YYYY-MM-DD) desde las partes guardadas en el paso 1. */
function buildBirthDate(draft: { birth_day?: string; birth_month?: string; birth_year?: string }): string {
  const pad = (v: string) => v.padStart(2, "0");
  return `${draft.birth_year}-${pad(draft.birth_month ?? "")}-${pad(draft.birth_day ?? "")}`;
}

/**
 * Paso 3 del onboarding: documentación y envío final.
 *
 * Al "Finalizar registro" revalida TODO el borrador (pasos 1 y 2), arma el
 * `StaffProfileCreate` completo y lo envía en una sola llamada a
 * `POST /student-staff/profile`. Si algún campo es inválido, muestra la lista
 * de errores y no llama al backend.
 *
 * Con éxito: limpia el borrador, refresca el estado del perfil (nace en
 * `"pendiente"`) y manda directo a `/status` para que el laborante vea de
 * inmediato la pantalla de "en revisión" en vez del dashboard.
 */
export default function OnboardingPaso3() {
  const router = useRouter();
  const { user } = useAuth();
  const { refresh } = useStaffStatus();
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

    const profile: StaffProfileCreate = {
      rut: draft.rut!.trim(),
      birth_date: buildBirthDate(draft),
      phone: draft.phone!.trim(),
      enrollment_number: draft.enrollment_number!.trim(),
      id_degree: draft.id_degree!,
    };

    setSubmitting(true);
    setErrors([]);
    try {
      const created = await studentStaffApi.createStaffProfile(user, profile);
      console.log("[onboarding] perfil creado", created); // TEMP: imprimir respuesta del backend
      clearDraft(); // Éxito: el borrador ya no se necesita

      // El estado del perfil acaba de pasar a "pendiente": refresca el
      // estado compartido ANTES de navegar, para que AuthGuard no enrute con
      // el valor viejo ("sin_perfil") y nos devuelva al formulario.
      await refresh();

      // De inmediato, a la pantalla de "en revisión" (`/status`).
      router.replace(routeForStaffStatus(created.status));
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
        className={`${styles["page__button"]} ${shared["btn-primary"]}`}
      >
        {submitting ? "Guardando…" : "Finalizar registro"}
      </button>
    </div>
  );
}
