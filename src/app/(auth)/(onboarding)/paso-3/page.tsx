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
import { StaffProfileCreate, StaffProfileStatus } from "@/modules/student-staff/types/student-profile";
import type { AcademicScheduleResponse } from "@/modules/student-staff/types/schedule";
import { studentStaffApi } from "@/modules/student-staff/api";
import { getCurrentAcademicPeriod } from "@/modules/student-staff/lib/period";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";
import { routeForStaffStatus } from "@/modules/auth/staff-routes";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Límite de tamaño del archivo de horario (igual al hint del dropzone). */
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

/** Arma `birth_date` (YYYY-MM-DD) desde las partes guardadas en el paso 1. */
function buildBirthDate(draft: { birth_day?: string; birth_month?: string; birth_year?: string }): string {
  const pad = (v: string) => v.padStart(2, "0");
  return `${draft.birth_year}-${pad(draft.birth_month ?? "")}-${pad(draft.birth_day ?? "")}`;
}

/**
 * Valida la planilla de horario antes de tocar el backend.
 *
 * El drag & drop ignora el `accept` del input, así que la comprobación de
 * extensión se hace acá. El backend acepta `.xlsx` y `.xls` (incluye las
 * exportaciones HTML de la Intranet guardadas como `.xls`).
 *
 * @returns Mensaje de error apto para la UI, o `null` si el archivo es válido.
 */
function validateScheduleFile(file: File | null): string | null {
  if (!file) return "Adjunta tu planilla de horario (.xlsx o .xls).";
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    return "Formato no soportado: sube tu horario en .xlsx o .xls.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "El archivo supera el máximo de 10MB.";
  }
  return null;
}

/**
 * Paso 3 del onboarding: documentación, horario y envío final.
 *
 * El flujo de envío tiene DOS fases, en este orden (lo exige el backend):
 *
 *  1. `POST /student-staff/profile` — crea el perfil y el rol "laborante",
 *     sin los cuales `POST /student-staff/availability/upload` responde 403/404.
 *  2. Upload de la planilla de horario (.xlsx/.xls) con el periodo académico
 *     vigente derivado de la fecha actual (`getCurrentAcademicPeriod`).
 *
 * Si la fase 2 falla después de crear el perfil, NO se re-intenta crear el
 * perfil (daría 409 por RUT/matrícula duplicados): se queda en esta página y
 * el botón pasa a "Reintentar subida de horario", que repite solo el upload.
 *
 * Al terminar: limpia el borrador, refresca el estado del perfil (nace en
 * `"pendiente"` en el backend real) y navega según el estado devuelto
 * (`routeForStaffStatus`): a `/status` si quedó "pendiente".
 */
export default function OnboardingPaso3() {
  const router = useRouter();
  const { user } = useAuth();
  const { refresh } = useStaffStatus();
  const { draft, clearDraft } = useOnboarding();
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  /**
   * `true` cuando el perfil ya quedó creado en el backend y solo falta
   * (o queda reintentar) la subida del horario.
   */
  const [profileCreated, setProfileCreated] = useState(false);
  /** Estado devuelto por `createStaffProfile`; se reutiliza al navegar tras el reintento. */
  const [createdStatus, setCreatedStatus] = useState<StaffProfileStatus>("pendiente");

  const setFileSafely = (next: File | null) => {
    // Un archivo nuevo invalida la fase previa: si ya se creó el perfil pero
    // el usuario cambió la planilla, el reintento debe subir la nueva.
    const fileError = validateScheduleFile(next);
    setFile(fileError ? null : next);
    setErrors(fileError && next ? [fileError] : []);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFileSafely(e.dataTransfer.files[0]);
    }
  };

  const handleFinalizar = async () => {
    if (!user) {
      setErrors(["Tu sesión expiró. Vuelve a iniciar sesión."]);
      return;
    }

    // 1. Revalida todo el borrador (pasos 1 y 2): si algo quedó inválido o
    //    vacío, ni siquiera se llama al backend.
    const fieldErrors = validateDraft(draft, ALL_FIELDS);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(
        ALL_FIELDS.filter((f) => fieldErrors[f]).map(
          (f) => `${FIELD_LABELS[f]}: ${fieldErrors[f]}`,
        ),
      );
      return;
    }

    // 2. El horario es obligatorio: sin planilla válida no se finaliza.
    const fileError = validateScheduleFile(file);
    if (fileError) {
      setErrors([fileError]);
      return;
    }

    setSubmitting(true);
    setErrors([]);

    // 3. Fase A: crear el perfil (solo la primera vez; el reintento la salta
    //    porque el perfil ya existe en el backend).
    if (!profileCreated) {
      const profile: StaffProfileCreate = {
        rut: draft.rut!.trim(),
        birth_date: buildBirthDate(draft),
        phone: draft.phone!.trim(),
        enrollment_number: draft.enrollment_number!.trim(),
        id_degree: draft.id_degree!,
      };
      try {
        const created = await studentStaffApi.createStaffProfile(user, profile);
        console.log("[onboarding] perfil creado", created.status); // TEMP: imprimir respuesta del backend
        // Perfil creado: a partir de acá los reintentos NO lo re-crean.
        setCreatedStatus(created.status);
        setProfileCreated(true);
      } catch (err) {
        setErrors([err instanceof Error ? err.message : "No se pudo guardar tu perfil."]);
        setSubmitting(false);
        return;
      }
    }

    // 4. Fase B: subir la planilla de horario con el periodo vigente.
    try {
      const { year, semester } = getCurrentAcademicPeriod();
      const schedule: AcademicScheduleResponse = await studentStaffApi.uploadAvailability(
        user,
        file!,
        year,
        semester,
      );
      console.log("[onboarding] horario cargado", schedule.id_schedule); // TEMP: imprimir respuesta del backend
      console.log(schedule);

      clearDraft(); // Éxito: el borrador ya no se necesita

      // El estado del perfil acaba de pasar a "pendiente": refresca el
      // estado compartido ANTES de navegar, para que AuthGuard no enrute con
      // el valor viejo ("sin_perfil") y nos devuelva al formulario.
      await refresh();

      // De inmediato, a la pantalla de estado (`/status` o dashboard según
      // el estado que devolvió el backend; en mock nace "aprobado").
      router.replace(routeForStaffStatus(createdStatus));
    } catch (err) {
      // Fallo parcial: el perfil ya existe (fase A superada). Se queda en esta
      // página y el botón ofrece reintentar SOLO la subida del horario.
      setErrors([
        err instanceof Error
          ? err.message
          : "No se pudo subir tu horario. Tu perfil ya quedó guardado; reintenta la subida.",
      ]);
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.page__header}>
        <h2 className={styles.page__title}>Documentación inicial</h2>
        <p className={styles.page__description}>
          Sube tu planilla de horario académico (.xlsx o .xls) para completar
          tu perfil de laborante.
        </p>
      </div>

      {/* Área de Drag and Drop (planilla de horario) */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={styles.page__dropzone}
      >
        <input
          type="file"
          accept=".xlsx,.xls"
          className={styles["page__dropzone-input"]}
          onChange={(e) => e.target.files && setFileSafely(e.target.files[0])}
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
              Planilla de horario en .xlsx o .xls, hasta 10MB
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
        {submitting
          ? "Guardando…"
          : profileCreated
            ? "Reintentar subida de horario"
            : "Finalizar registro"}
      </button>
    </div>
  );
}
