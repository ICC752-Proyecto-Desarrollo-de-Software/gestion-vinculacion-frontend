"use client";

import { useState } from "react";
import ActivityCard from "@/components/ui/Activity/Activity";
import HorarioAcademico from "@/modules/student-staff/components/AcademicSchedule/AcademicSchedule";
import AnotacionesSection from "@/modules/student-staff/components/AnotationsSection/AnotationsSection";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";

import styles from "./LaboranteDashboard.module.css";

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
  const { date, setDate } = useCalendarState();
  // Los datos de actividades viven en el dominio: el store solo trae la fecha.
  const { events } = useActivities(monthWindow(date));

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
     <div className={styles.dashboard}>
      {/* Título de la Vista */}
      <h2 className={styles.dashboard__title}>Inicio</h2>

      {/* Grilla principal de 2 columnas (Izquierda: Actividades y Horario | Derecha: Calendario y Anotaciones) */}
      <div className={styles.dashboard__grid}>
        {/* Columna Izquierda (Ocupa 2 columnas) */}
        <div className={styles["dashboard__main-content"]}>
          {/* Próximas Actividades */}
          <div className={styles.dashboard__section}>
            <h3 className={styles["dashboard__section-title"]}>
              Próximas actividades
            </h3>
            <div className={styles["dashboard__activities-list"]}>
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
        <div className={styles.dashboard__sidebar}>
          {/* Calendario */}
          <div className={styles.dashboard__section}>
            <h3 className={styles["dashboard__section-title"]}>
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
