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
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useAuth } from "@/modules/auth/providers/auth-provider";

import styles from "./CoordinadorDashboard.module.css";
import shared from "@/styles/shared.module.css";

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
  const { date, setDate } = useCalendarState();
  // Datos de actividades en el dominio; la fecha de navegación, en la vista.
  const { events } = useActivities(monthWindow(date));
  // El rol se consulta aquí (dónde se decide la UI), no dentro de la vista.
  const { session } = useAuth();
  const canCreateActivity = session?.role === "coordinador";

  return (
    <div className={styles.dashboard}>
      {/* Título de la Vista */}
      <h2 className={styles.dashboard__title}>Inicio</h2>

      {/* SECCIÓN SUPERIOR: Métricas (izq) y Accesos Rápidos/Calendario (der) */}
      <div className={styles.dashboard__grid}>
        {/* Métricas */}
        <div className={styles["dashboard__metrics-section"]}>
          <h3 className={styles["dashboard__section-title"]}>Métricas</h3>
          <div className={styles["dashboard__metrics-grid"]}>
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
        <div className={styles.dashboard__sidebar}>
          <div className={styles["dashboard__sidebar-block"]}>
            <h3 className={styles["dashboard__section-title"]}>
              Accesos Rápidos
            </h3>
            <div className={styles["dashboard__quick-actions"]}>
              {canCreateActivity && (
                <button
                  type="button"
                  className={`${styles.dashboard__button} ${shared["btn-primary"]}`}
                >
                  <Plus size={16} />
                  Crear Actividad
                </button>
              )}
              <button
                type="button"
                className={`${styles.dashboard__button} ${shared["btn-secondary"]}`}
              >
                <FileText
                  size={16}
                  className={styles["dashboard__button-icon"]}
                />
                Obtener Informes
              </button>
            </div>
          </div>

          <div className={styles["dashboard__sidebar-block"]}>
            <h3 className={styles["dashboard__section-title"]}>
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

      {/* SECCIÓN INFERIOR: Próximas Actividades */}
      <div className={styles["dashboard__activities-section"]}>
        <h3 className={styles["dashboard__section-title"]}>
          Próximas actividades
        </h3>
        <div className={styles["dashboard__activities-list"]}>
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
