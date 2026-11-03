"use client";

import { useMemo } from "react";
import {
  Building2,
  MapPin,
  Users,
  UserCheck,
} from "lucide-react";
import Kpi from "@/components/ui/Kpi/Kpi";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { useAuth } from "@/modules/auth/providers/auth-provider";

import styles from "./CoordinadorDashboard.module.css";
import shared from "@/styles/shared.module.css";
import ActivityList from "@/modules/activities/components/ActivityList/ActivityList";

const metricsData = [
  { title: "Colegios visitados", value: 24, icon: Building2 },
  { title: "Comunas visitadas", value: 10, icon: MapPin },
  { title: "Laborantes mensuales", value: 300, icon: Users },
  { title: "Laborantes activos", value: 300, icon: UserCheck },
];

export default function CoordinadorDashboard() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  const { date, setDate } = useCalendarState();
  // Datos de actividades en el dominio; la fecha de navegación, en la vista.
  const { activities, loading, error } = useActivities(monthWindow(date));
  // El rol se consulta aquí (dónde se decide la UI), no dentro de la vista.
  const { session } = useAuth();
  const canCreateActivity = session?.role === "coordinador";

  // "Próximas": las del rango del mes que aún no empezaron, en orden ascendente.
  const proximas = useMemo(() => {
    const ahora = Date.now();
    return activities
      .filter((activity) => new Date(activity.start).getTime() >= ahora)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [activities]);

  return (
    <div className={styles.dashboard}>
      <h2 className={styles.dashboard__title}>Inicio</h2>
      <div className={styles.dashboard__grid}>
        {/* Columna izquierda: contenido principal */}
        <div className={styles["dashboard__main"]}>
          <div className={styles["dashboard__metrics-section"]}>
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

          <ActivityList
            title={"Próximas actividades"}
            activities={proximas}
            loading={loading}
            error={error}
            onDetailsClick={(activity) => {
              if (activity.id !== undefined) {
                openActivityDetail(activity.id);
              }
            }}
          />
        </div>

        {/* Columna derecha: accesos rápidos y calendario */}
        <div className={styles.dashboard__sidebar}>
          <div className={styles["dashboard__sidebar-block"]}>
            <div className={`${shared.card} ${styles["dashboard__quick-actions"]}`}>
              <h3 className={styles["dashboard__section-title"]}>
                Accesos Rápidos
              </h3>
              {canCreateActivity && (
                <button
                  type="button"
                  className={`${styles.dashboard__button} ${shared["btn-primary"]}`}
                >
                  Crear Actividad
                </button>
              )}

              <button
                type="button"
                className={`${styles.dashboard__button} ${shared["btn-secondary"]}`}
              >
                Obtener Informes
              </button>
            </div>
          </div>

          <div className={styles["dashboard__sidebar-block"]}>
            <MiniCalendar
              events={activities}
              date={date}
              onDateChange={setDate}
              onOpenDetails={(ev) => openActivityDetail(ev.id)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
