import { 
  CalendarIcon,
  MapPin
} from "lucide-react";
import { ACTIVITY_TYPE_LABELS, ActivityType } from "../../types/activity";
import { 
  formatActivityDate,
  activityDayNumber, 
  activityWeekdayShort 
} from "@/modules/activities/lib/date";

import styles from "./ActivityCard.module.css";
import shared from "@/styles/shared.module.css";

interface ActivityCardProps {
  date: string;
  title: string;
  type?: ActivityType;
  location?: string;
  onDetailsClick?: () => void;
}

export default function ActivityCard({
  date,
  title,
  type,
  location,
  onDetailsClick,
}: ActivityCardProps) {
  const formattedDate = formatActivityDate(date);
  const day = activityDayNumber(date);
  const weekDay = activityWeekdayShort(date);

  return (
    <button 
      type="button"
      onClick={onDetailsClick}
      className={`${shared.card} ${styles.activity}`}
    >
      <div className={styles.content}>
        <div className={styles.date}>
          <span className={styles.day}>{day}</span>
          <span className={styles["week-day"]}>{weekDay}</span>
        </div>

        <div className={styles.details}>
          <h4 className={styles.title}>{title}</h4>
          <div className={styles.tags}>
            {type && (
              <div className={`${styles.tag} ${styles.type}`}>
                {ACTIVITY_TYPE_LABELS[type]}
              </div>
            )}
            <div className={styles.tag}>
              <CalendarIcon size={13} />
              <span>{formattedDate}</span>
            </div>
            {location && (
              <div className={`${styles.tag} ${styles.location}`}>
                <MapPin size={13} />
                <span title={location}>{location}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
