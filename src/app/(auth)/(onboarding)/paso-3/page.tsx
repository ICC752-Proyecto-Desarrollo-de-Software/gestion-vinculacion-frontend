// src/modules/auth/components/OnboardingPaso3.tsx
"use client";

import React, { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";

export default function OnboardingPaso3() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFinalizar = () => {
    // Aquí envías toda la información acumulada de los 3 pasos al backend
    router.replace("/"); // Redirige al inicio del dashboard una vez completado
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

      <button
        type="button"
        onClick={handleFinalizar}
        className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
      >
        Finalizar registro
      </button>
    </div>
  );
}
