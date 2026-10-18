// src/app/(auth)/(onboarding)/paso-1/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/auth/providers/onboarding-provider";
import FieldError from "@/modules/auth/components/field-error";
import {
  FIELD_IDS,
  STEP1_FIELDS,
  validateDraft,
  type FieldErrors,
} from "@/modules/auth/validation";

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
    <div className="space-y-6 w-full">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Crea tu cuenta
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Completa el formulario con tus datos personales y académicos para
          crear tu perfil de Laborante.[cite: 11]
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor={FIELD_IDS.full_name}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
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
            aria-describedby={errors.full_name ? `${FIELD_IDS.full_name}-error` : undefined}
            className={`w-full px-4 py-2.5 rounded-xl border ${
              errors.full_name ? "border-red-400" : "border-blue-400"
            } focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800 shadow-xs`}
          />
          <FieldError fieldId={FIELD_IDS.full_name} message={errors.full_name} />
        </div>

        <div>
          <label
            htmlFor={FIELD_IDS.rut}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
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
            aria-describedby={errors.rut ? `${FIELD_IDS.rut}-error` : undefined}
            className={`w-full px-4 py-2.5 rounded-xl border ${
              errors.rut ? "border-red-400" : "border-slate-200"
            } focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800`}
          />
          <FieldError fieldId={FIELD_IDS.rut} message={errors.rut} />
        </div>

        <div>
          <label
            htmlFor={FIELD_IDS.birth_date}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Fecha de nacimiento
          </label>
          <div className="grid grid-cols-3 gap-3">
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
              aria-describedby={errors.birth_date ? `${FIELD_IDS.birth_date}-error` : undefined}
              className={`px-3 py-2.5 rounded-xl border ${
                errors.birth_date ? "border-red-400" : "border-slate-200"
              } focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center`}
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
              className={`px-3 py-2.5 rounded-xl border ${
                errors.birth_date ? "border-red-400" : "border-slate-200"
              } focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center`}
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
              className={`px-3 py-2.5 rounded-xl border ${
                errors.birth_date ? "border-red-400" : "border-slate-200"
              } focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center`}
            />
          </div>
          <FieldError fieldId={FIELD_IDS.birth_date} message={errors.birth_date} />
        </div>

        <div>
          <label
            htmlFor={FIELD_IDS.phone}
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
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
            aria-describedby={errors.phone ? `${FIELD_IDS.phone}-error` : undefined}
            className={`w-full px-4 py-2.5 rounded-xl border ${
              errors.phone ? "border-red-400" : "border-slate-200"
            } focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800`}
          />
          <FieldError fieldId={FIELD_IDS.phone} message={errors.phone} />
        </div>

        <button
          type="submit"
          className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm cursor-pointer mt-6"
        >
          Confirmar
        </button>
      </form>
    </div>
  );
}
