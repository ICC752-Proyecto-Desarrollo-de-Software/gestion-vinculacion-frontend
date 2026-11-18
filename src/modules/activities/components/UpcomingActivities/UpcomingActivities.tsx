"use client";

import { useId } from "react";
import { colorVars } from "@/modules/calendar/lib/colors";
import type { Activity } from "@/modules/activities/types/activity";
import shared from "@/styles/shared.module.css";
import styles from "./UpcomingActivities.module.css";

export interface UpcomingActivitiesProps {
  activities: Activity[];
  loading?: boolean;
  error?: string | null;
  /** Cantidad máxima de actividades visibles en la lista reducida. */
  maxItems?: number;
  emptyLabel?: string;
  /** Texto opcional alineado a la derecha en cada fila (p. ej. fecha u hora). */
  formatExtra?: (activity: Activity) => string | undefined;
  onSelectActivity: (activity: Activity) => void;
}

export default function UpcomingActivities({
  activities,
  loading = false,
  error = null,
  maxItems = 5,
  emptyLabel = "No tienes actividades programadas próximamente.",
  formatExtra,
  onSelectActivity,
}: UpcomingActivitiesProps) {
  const titleId = useId();
  const visibleActivities = activities.slice(0, maxItems);

  return (
    <section
      aria-labelledby={titleId}
      className={`${shared.card} ${styles.card}`}
    >
      <h3 id={titleId} className={styles.title}>
        Próximas actividades
      </h3>

      {!loading && !error && (
        <p className={styles.meta}>
          {activities.length > maxItems
            ? `Mostrando ${visibleActivities.length} de ${activities.length} actividades`
            : `${activities.length} actividad${activities.length === 1 ? "" : "es"}`}
        </p>
      )}

      {loading ? (
        <ul className={styles.list} aria-busy="true">
          {Array.from({ length: 3 }).map((_, idx) => (
            <li key={idx} className={styles["skeleton-row"]}>
              <span className={styles["skeleton-dot"]} aria-hidden="true" />
              <span className={styles["skeleton-bar"]} aria-hidden="true" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <p className={styles.empty}>{error}</p>
      ) : visibleActivities.length === 0 ? (
        <p className={styles.empty}>{emptyLabel}</p>
      ) : (
        <ul className={styles.list}>
          {visibleActivities.map((activity, index) => {
            const extra = formatExtra?.(activity);
            return (
              <li key={activity.id ?? `${activity.title}-${index}`}>
                <button
                  type="button"
                  className={styles.item}
                  style={activity.color ? colorVars(activity.color) : undefined}
                  onClick={() => onSelectActivity(activity)}
                >
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles["item-title"]}>{activity.title}</span>
                  {extra && (
                    <span className={styles["item-extra"]}>{extra}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
