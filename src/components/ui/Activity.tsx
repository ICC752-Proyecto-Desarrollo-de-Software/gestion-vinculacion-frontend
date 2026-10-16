// src/components/ui/ActivityCard.tsx
import React from "react";
import { Calendar as CalendarIcon } from "lucide-react";

interface ActivityCardProps {
  date: string;
  title: string;
  onDetailsClick?: () => void;
}

export default function ActivityCard({
  date,
  title,
  onDetailsClick,
}: ActivityCardProps) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">
          <CalendarIcon size={13} />
          <span>{date}</span>
        </div>
        <h4 className="font-bold text-slate-900 text-sm">{title}</h4>
      </div>
      <button
        type="button"
        onClick={onDetailsClick}
        className="px-4 py-2 bg-[#003b7e] hover:bg-blue-900 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
      >
        Ver detalles &gt;
      </button>
    </div>
  );
}
