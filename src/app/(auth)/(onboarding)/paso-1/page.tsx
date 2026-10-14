// src/app/(auth)/(onboarding)/paso-1/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/modules/auth/onboarding-provider";

/**
 * Paso 1 del onboarding: datos personales.
 * Guarda en el borrador compartido (paso 1 → 2 → 3) y avanza al paso 2.
 */
export default function Paso1Page() {
  const router = useRouter();
  const { draft, updateDraft } = useOnboarding();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // La fecha viaja por partes en el borrador; se arma `YYYY-MM-DD` al final.
    const { birth_day: d, birth_month: m, birth_year: y } = draft;
    if (!d || !m || !y) {
      setError("Completa la fecha de nacimiento.");
      return;
    }
    if (y.length !== 4 || Number(m) < 1 || Number(m) > 12 || Number(d) < 1 || Number(d) > 31) {
      setError("Fecha de nacimiento inválida.");
      return;
    }

    setError(null);
    router.push("/paso-2");
  };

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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nombre completo
          </label>
          <input
            type="text"
            placeholder="Juan Pablo"
            required
            value={draft.full_name ?? ""}
            onChange={(e) => updateDraft({ full_name: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800 shadow-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Rut
          </label>
          <input
            type="text"
            placeholder="98765432-1"
            required
            value={draft.rut ?? ""}
            onChange={(e) => updateDraft({ rut: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Fecha de nacimiento
          </label>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="Día"
              required
              value={draft.birth_day ?? ""}
              onChange={(e) => updateDraft({ birth_day: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="Mes"
              required
              value={draft.birth_month ?? ""}
              onChange={(e) => updateDraft({ birth_month: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="Año"
              required
              value={draft.birth_year ?? ""}
              onChange={(e) => updateDraft({ birth_year: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800 text-center"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Número de teléfono
          </label>
          <input
            type="tel"
            placeholder="+56 987654321"
            required
            value={draft.phone ?? ""}
            onChange={(e) => updateDraft({ phone: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm text-slate-800"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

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
