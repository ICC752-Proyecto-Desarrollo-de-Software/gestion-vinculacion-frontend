// src/app/(auth)/(onboarding)/paso-1/page.tsx
"use client";

import React from "react";
import { useRouter } from "next/navigation";

export default function Paso1Page() {
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Aquí puedes guardar los datos temporalmente y avanzar al paso 2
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
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Fecha de nacimiento
          </label>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Día"
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800 text-center"
            />
            <input
              type="text"
              placeholder="Mes"
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800 text-center"
            />
            <input
              type="text"
              placeholder="Año"
              className="px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800 text-center"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Número de teléfono
          </label>
          <input
            type="text"
            placeholder="+56 987654321"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm text-slate-800"
          />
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
