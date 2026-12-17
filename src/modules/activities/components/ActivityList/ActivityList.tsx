import { Activity } from "../../types/activity";
import ActivityCard from "../ActivityCard/ActivityCard";
import styles from "./ActivityList.module.css";
import shared from "@/styles/shared.module.css"

interface ActivityListProps {
  title: string;
  activities: Activity[];
  /** `true` mientras se consulta: muestra "Cargando…" en vez del vacío. */
  loading?: boolean;
  /** Mensaje de fallo de la consulta; si hay, se muestra en vez de la lista. */
  error?: string | null;
  noActivitiesLabel?: string;
  onDetailsClick?: (activity: Activity) => void;
}

export default function ActivityList({
  title,
  activities,
  loading = false,
  error = null,
  noActivitiesLabel = "No tienes actividades",
  onDetailsClick,
}: ActivityListProps) {
  return (
    <div className={`${shared.card} ${styles.container}`}>
      {loading ? (
        <p className={styles.emptyMessage}>Cargando actividades…</p>
      ) : error ? (
        <p className={styles.emptyMessage}>{error}</p>
      ) : activities.length > 0 ? (
        <>
          <h3 className={styles.title}>{title}</h3>
          <div className={styles.list}>
            {activities.map((activity) => (
              <ActivityCard
                key={activity.id}
                date={activity.start}
                title={activity.title}
                type={activity.activityType}
                location={activity.location}
                color={activity.color}
                onDetailsClick={() => onDetailsClick?.(activity)}
              />
            ))}
          </div>
        </>
      ) : (
        <p className={styles.emptyMessage}>
          {noActivitiesLabel}
        </p>
      )}
    </div>
  );
}
