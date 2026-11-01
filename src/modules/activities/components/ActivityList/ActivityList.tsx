import { Activity } from "../../types/activity";
import ActivityCard from "../ActivityCard/ActivityCard";
import styles from "./ActivityList.module.css";
import shared from "@/styles/shared.module.css";

interface ActivityListProps {
  title: string;
  activities: Activity[];
  onDetailsClick?: (activity: Activity) => void;
}

export default function ActivityList({
  title,
  activities,
  onDetailsClick,
}: ActivityListProps) {
  return (
    <div className={`${shared.card} ${styles.container}`}>
      {activities.length > 0 ? (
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
                onDetailsClick={() => onDetailsClick?.(activity)}
              />
            ))}
          </div>
        </>
      ) : (
        <p className={styles.emptyMessage}>
          No tienes actividades
        </p>
      )}
    </div>
  );
}
