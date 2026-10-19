"use client";

import { useState } from "react";
import ActivityCard from "@/components/ui/Activity/Activity";
import HorarioAcademico from "@/components/ui/AcademicSchedule/AcademicSchedule";
import AnotacionesSection from "@/components/ui/AnotationsSection/AnotationsSection";

import { useCalendarState } from "@/modules/activities/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/activities/calendar/components/MiniCalendar/MiniCalendar";


const actividadesLaborante = [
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

const anotacionesIniciales = [
  { id: 1, texto: "En noviembre tengo disponibilidad adicional los viernes." },
  {
    id: 2,
    texto: "Aunque los miércoles no tengo clases, ocupo ese día para trabajar.",
  },
];

export default function LaboranteDashboard() {
  const [anotaciones, setAnotaciones] = useState(anotacionesIniciales);
  const { events, date, setDate } = useCalendarState();

  const eliminarAnotacion = (id: number) => {
    setAnotaciones(anotaciones.filter((nota) => nota.id !== id));
  };

  const agregarAnotacion = () => {
    const nuevaNota = {
      id: Date.now(),
      texto: "Nueva anotación de disponibilidad registrada.",
    };
    setAnotaciones([...anotaciones, nuevaNota]);
  };

  return (
    <div className="w-full space-y-6">
      {/* Título de la Vista */}
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-6">
        Inicio
      </h2>

      {/* Grilla principal de 2 columnas (Izquierda: Actividades y Horario | Derecha: Calendario y Anotaciones) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 w-full">
        {/* Columna Izquierda (Ocupa 2 columnas) */}
        <div className="xl:col-span-2 space-y-8">
          {/* Próximas Actividades */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Próximas actividades
            </h3>
            <div className="space-y-3">
              {actividadesLaborante.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  date={activity.date}
                  title={activity.title}
                  onDetailsClick={() =>
                    console.log(`Ver detalles ${activity.id}`)
                  }
                />
              ))}
            </div>
          </div>

          {/* Horario Académico */}
          <HorarioAcademico />
        </div>

        {/* Columna Derecha (Ocupa 1 columna) */}
        <div className="space-y-8">
          {/* Calendario */}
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

          {/* Sección Anotaciones */}
          <AnotacionesSection
            anotaciones={anotaciones}
            onDelete={eliminarAnotacion}
            onAddClick={agregarAnotacion}
          />
        </div>
      </div>
    </div>
  );
}
