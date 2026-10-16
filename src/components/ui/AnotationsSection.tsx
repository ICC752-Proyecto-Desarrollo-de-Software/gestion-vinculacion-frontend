// src/components/ui/AnotacionesSection.tsx
import React from "react";
import { Plus } from "lucide-react";

interface Anotacion {
  id: number;
  texto: string;
}

interface AnotacionesSectionProps {
  anotaciones: Anotacion[];
  onDelete: (id: number) => void;
  onAddClick: () => void;
}

export default function AnotacionesSection({
  anotaciones,
  onDelete,
  onAddClick,
}: AnotacionesSectionProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700">Anotaciones</h3>

      <div className="space-y-2.5">
        {anotaciones.map((nota) => (
          <div
            key={nota.id}
            className="bg-[#fef9c3] border border-[#fde047] p-3.5 rounded-xl shadow-xs flex items-start justify-between gap-3 text-slate-800 text-xs font-medium"
          >
            <p className="leading-relaxed">{nota.texto}</p>
            <button
              type="button"
              onClick={() => onDelete(nota.id)}
              className="text-slate-500 hover:text-slate-900 font-bold px-1.5 py-0.5 rounded transition-colors shrink-0"
              aria-label="Cerrar anotación"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAddClick}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
      >
        <span>Añadir anotación</span>
        <Plus size={16} />
      </button>
    </div>
  );
}
