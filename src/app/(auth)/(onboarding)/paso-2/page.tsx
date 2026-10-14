// src/app/(auth)/(onboarding)/paso-2/page.tsx
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/auth/onboarding-provider";

/**
 * Paso 2 del onboarding: datos académicos.
 * Guarda en el borrador compartido y avanza al paso 3 (documentación).
 *
 * El `value` de cada opción es el texto completo: el backend espera la
 * facultad/carrera como string legible (ej. "Facultad de Ingeniería y Ciencias").
 */
export default function Paso2Page() {
  const router = useRouter();
  const { draft, updateDraft } = useOnboarding();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Avanzar al paso 3 (Drag and Drop de archivos)
    router.push("/paso-3");
  };

  return (
    <div className="space-y-6 w-full">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Crea tu cuenta
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Completa el formulario con tus datos personales y académicos para
          crear tu perfil de Laborante.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Número de matrícula
          </label>
          <input
            type="text"
            placeholder="98765432121"
            required
            value={draft.enrollment_number ?? ""}
            onChange={(e) => updateDraft({ enrollment_number: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Facultad
          </label>
          <select
            required
            value={draft.faculty ?? ""}
            onChange={(e) => updateDraft({ faculty: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-500 bg-white cursor-pointer"
          >
            <option value="" disabled>
              Selecciona tu facultad
            </option>
            <option value="Facultad de Ingeniería y Ciencias">
              Facultad de Ingeniería y Ciencias
            </option>
            <option value="Facultad de Medicina">Facultad de Medicina</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Carrera
          </label>
          <select
            required
            value={draft.career ?? ""}
            onChange={(e) => updateDraft({ career: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-500 bg-white cursor-pointer"
          >
            <option value="" disabled>
              Selecciona tu carrera
            </option>
            <option value="Ingeniería Civil Informática">
              Ingeniería Civil Informática
            </option>
            <option value="Ingeniería en Ejecución en Computación">
              Ingeniería en Ejecución en Computación
            </option>
          </select>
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
