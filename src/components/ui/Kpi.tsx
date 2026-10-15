// src/components/ui/MetricCard.tsx
import React from "react";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
}

export default function Kpi({ title, value, icon: Icon }: MetricCardProps) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase max-w-[140px]">
          {title}
        </span>
        <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
          <Icon size={20} />
        </div>
      </div>
      <div className="mt-4">
        <span className="text-3xl font-extrabold text-blue-600">{value}</span>
      </div>
    </div>
  );
}
