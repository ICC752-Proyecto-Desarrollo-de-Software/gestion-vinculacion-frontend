"use client";

import { useState } from "react";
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
import { validateScheduleFile } from "@/modules/student-staff/lib/schedule-file";
import ScheduleDropzone from "@/modules/student-staff/components/ScheduleDropzone/ScheduleDropzone";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";
import { routeForStaffStatus } from "@/modules/auth/staff-routes";
import { USE_MOCK } from "@/lib/api/config";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Arma `birth_date` (YYYY-MM-DD) desde las partes guardadas en el paso 1. */
function buildBirthDate(draft: { birth_day?: string; birth_month?: string; birth_year?: string }): string {
  const day = draft.birth_day?.trim() || "01";
  const month = draft.birth_month?.trim() || "01";
  const year = draft.birth_year?.trim() || String(new Date().getFullYear() - 25);
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/**
 * En mock, si el usuario no eligió archivo, se crea una planilla ficticia para
 * que el flujo pueda continuar sin bloquear por validación de archivo.
 */
function getEffectiveScheduleFile(file: File | null): File | null {
  if (file) return file;
  if (!USE_MOCK) return null;
  return new File(["mock schedule content"], "horario-mock.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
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
 * La validación del archivo (extensión/tamaño, también en drag & drop) vive
 * en `ScheduleDropzone` → `lib/schedule-file.ts`; acá se re-valida al enviar
 * por si el usuario nunca eligió archivo.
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

  /**
   * Archivo válido del dropzone: lo guarda y limpia errores previos.
   * Cambiar la planilla tras crear el perfil es válido: el reintento sube
   * el archivo nuevo (el backend reemplaza los bloques del periodo).
   */
  const handleFile = (next: File) => {
    setFile(next);
    setErrors([]);
  };

  /** Archivo rechazado (formato o tamaño): sin archivo y mensaje en pantalla. */
  const handleFileError = (message: string) => {
    setFile(null);
    setErrors([message]);
  };

  const handleFinalizar = async () => {
    if (!user) {
      setErrors(["Tu sesión expiró. Vuelve a iniciar sesión."]);
      return;
    }

    const effectiveFile = getEffectiveScheduleFile(file);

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
    const fileError = validateScheduleFile(effectiveFile);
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
        rut: draft.rut?.trim() || (USE_MOCK ? "11.111.111-1" : ""),
        birth_date: buildBirthDate(draft),
        phone: draft.phone?.trim() || (USE_MOCK ? "+56900000000" : undefined),
        enrollment_number: draft.enrollment_number?.trim() || (USE_MOCK ? "202400001-1" : ""),
        id_degree: draft.id_degree ?? (USE_MOCK ? 1 : 0),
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
        effectiveFile!,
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
      <ScheduleDropzone
        file={file}
        onFile={handleFile}
        onError={handleFileError}
        disabled={submitting}
      />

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
