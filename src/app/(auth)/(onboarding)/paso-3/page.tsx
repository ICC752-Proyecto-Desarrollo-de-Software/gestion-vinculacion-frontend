// src/app/(auth)/(onboarding)/paso-3/page.tsx
"use client";

import React, { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useOnboarding } from "@/modules/auth/providers/onboarding-provider";
import { createStudentProfile } from "@/lib/api";
import {
  ALL_FIELDS,
  FIELD_LABELS,
  validateDraft,
} from "@/modules/auth/validation";
import type { StudentProfile } from "@/modules/users/types/student-profile";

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
      await createStudentProfile(user, profile);
      clearDraft(); // Éxito: el borrador ya no se necesita
      router.replace("/"); // Redirige al dashboard
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "No se pudo guardar tu perfil."]);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Documentación inicial
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Arrastra y suelta tu documento de habilitación o certificado para
          finalizar tu perfil.
        </p>
      </div>

      {/* Área de Drag and Drop */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-2xl p-8 text-center flex flex-col items-center justify-center bg-slate-50 transition-colors cursor-pointer relative"
      >
        <input
          type="file"
          className="absolute inset-0 opacity-0 cursor-pointer"
          onChange={(e) => e.target.files && setFile(e.target.files[0])}
        />
        <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
          <UploadCloud size={24} />
        </div>
        {file ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <FileText size={18} className="text-blue-600" />
            <span>{file.name}</span>
          </div>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-700">
              Arrastra tu archivo aquí o{" "}
              <span className="text-blue-600 underline">
                búscalo en tu equipo
              </span>
            </p>
            <p className="text-xs text-slate-400 mt-1">
              PDF, DOCX o imágenes de hasta 10MB
            </p>
          </>
        )}
      </div>

      {/* Nota: el archivo aún no se envía — el backend no expone endpoint de
          subida en POST /auth/student/profile (solo los campos del perfil). */}

      {errors.length > 0 && (
        <div role="alert" className="text-sm text-red-600 space-y-1">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={handleFinalizar}
        disabled={submitting}
        className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
      >
        {submitting ? "Guardando…" : "Finalizar registro"}
      </button>
    </div>
  );
}
