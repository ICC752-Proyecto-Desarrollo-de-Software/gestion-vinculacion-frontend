// src/app/(auth)/(onboarding)/paso-3/page.tsx
"use client";

import React, { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/auth-provider";
import { useOnboarding } from "@/modules/auth/onboarding-provider";
import { createStudentProfile } from "@/lib/api";
import type { StudentProfile, StudentProfileDraft } from "@/modules/auth/types/student-profile";

/** Arma `birth_date` (YYYY-MM-DD) desde las partes guardadas en el paso 1. */
function buildBirthDate(draft: StudentProfileDraft): string {
  const pad = (v: string) => v.padStart(2, "0");
  return `${draft.birth_year}-${pad(draft.birth_month ?? "")}-${pad(draft.birth_day ?? "")}`;
}

/** Campos mínimos del perfil sin los cuales no se puede enviar. */
const REQUIRED_FIELDS: Array<keyof StudentProfileDraft> = [
  "full_name",
  "rut",
  "birth_day",
  "birth_month",
  "birth_year",
  "phone",
  "enrollment_number",
  "faculty",
  "career",
];

/**
 * Paso 3 del onboarding: documentación y envío final.
 *
 * Al "Finalizar registro" arma el `StudentProfile` completo con el borrador
 * de los pasos 1 y 2 y lo envía en una sola llamada a `POST /auth/student/profile`.
 */
export default function OnboardingPaso3() {
  const router = useRouter();
  const { user } = useAuth();
  const { draft, clearDraft } = useOnboarding();
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFinalizar = async () => {
    if (!user) {
      setError("Tu sesión expiró. Vuelve a iniciar sesión.");
      return;
    }

    // Si se volvió atrás y algún campo quedó vacío, ni siquiera se llama al backend.
    const missing = REQUIRED_FIELDS.filter((key) => !draft[key]?.trim());
    if (missing.length > 0) {
      setError("Faltan datos del perfil. Revisa los pasos anteriores.");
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
    setError(null);
    try {
      await createStudentProfile(user, profile);
      clearDraft(); // Éxito: el borrador ya no se necesita
      router.replace("/"); // Redirige al dashboard
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar tu perfil.");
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

      {error && <p className="text-sm text-red-600">{error}</p>}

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
