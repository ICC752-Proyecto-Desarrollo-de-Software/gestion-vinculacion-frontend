"use client";

import {
  Building2,
  MapPin,
  Users,
  UserCheck,
  Plus,
  FileText,
} from "lucide-react";
import Kpi from "@/components/ui/Kpi/Kpi";
import Activity from "@/components/ui/Activity/Activity";

import { useCalendarState } from "@/modules/activities/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/activities/calendar/components/MiniCalendar/MiniCalendar";

const metricsData = [
  { title: "Cantidad de colegios visitados", value: 24, icon: Building2 },
  { title: "Cantidad de comunas visitadas", value: 10, icon: MapPin },
  { title: "Cantidad de laborantes mensuales", value: 300, icon: Users },
  { title: "Cantidad de laborantes activos", value: 300, icon: UserCheck },
];

const activitiesData = [
  {
    id: 1,
    date: "18 Jun 2026 • 10:30 hrs",
    title: "Laborantía de Química y Biología Molecular (Sesión 2)",
  },
  {
    id: 2,
    date: "18 Jun 2026 • 10:30 hrs",
    title: "Laborantía de Química y Biología Molecular (Sesión 2)",
  },
];

export default function CoordinadorDashboard() {
  const { events, date, setDate, canCreateActivity } = useCalendarState();

  return (
    <div className="w-full space-y-6">
      {/* Título de la Vista */}
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-6">
        Inicio
      </h2>

      {/* SECCIÓN SUPERIOR: Métricas (izq) y Accesos Rápidos/Calendario (der) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 w-full">
        {/* Métricas (Ocupa 2 columnas arriba) */}
        <div className="xl:col-span-2">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Métricas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {metricsData.map((metric, index) => (
              <Kpi
                key={index}
                title={metric.title}
                value={metric.value}
                icon={metric.icon}
              />
            ))}
          </div>
        </div>

        {/* Columna Derecha Superior: Accesos Rápidos y Calendario */}
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Accesos Rápidos
            </h3>
            <div className="space-y-2.5">
              {canCreateActivity && (
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#003b7e] hover:bg-blue-900 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  <Plus size={16} />
                  Crear Actividad
                </button>
              )}
              <button
                type="button"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <FileText size={16} className="text-sky-700" />
                Generar Informes
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Calendario
            </h3>
            <MiniCalendar
              events={events}
              date={date}
              onDateChange={setDate}
            />
          </div>
        </div>
      </div>

      {/* SECCIÓN INFERIOR: Próximas Actividades (Ocupa todo el ancho abajo, ideal si crece la lista) */}
      <div className="w-full pt-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">
          Próximas actividades
        </h3>
        <div className="space-y-3">
          {activitiesData.map((activity) => (
            <Activity
              key={activity.id}
              date={activity.date}
              title={activity.title}
              onDetailsClick={() =>
                console.log(`Ver detalles de actividad ${activity.id}`)
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
