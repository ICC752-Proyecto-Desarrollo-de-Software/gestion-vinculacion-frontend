import { 
  CalendarIcon,
  Clock,
  MapPin,
  Wallet
} from "lucide-react";
import { ACTIVITY_TYPE_LABELS, ActivityType } from "../../types/activity";
import { 
  formatActivityDate,
  activityDayNumber, 
  activityWeekdayShort 
} from "@/modules/activities/lib/date";
import { colorVars } from "@/modules/calendar/lib/colors";

import styles from "./ActivityCard.module.css";

/** Tono del chip de confirmación de asistencia. */
export type ConfirmationTone = "success" | "danger" | "muted";

interface ActivityCardProps {
  date: string;
  title: string;
  type?: ActivityType;
  location?: string;
  color?: string;
  /** Horas cumplidas ya formateadas (`"2 h"`); solo la pinta el historial. */
  hours?: string;
  /** Honorarios ya formateados (`"$40.000"`); solo la pinta el historial. */
  payment?: string;
  /** Chip de estado de confirmación; solo lo pinta el historial. */
  confirmation?: { label: string; tone: ConfirmationTone };
  onDetailsClick?: () => void;
}

/** Clase del chip según el tono (sin índice dinámico sobre CSS modules). */
function confirmationClass(tone: ConfirmationTone): string {
  if (tone === "success") return styles["chip--success"];
  if (tone === "danger") return styles["chip--danger"];
  return styles["chip--muted"];
}

export default function ActivityCard({
  date,
  title,
  type,
  location,
  color,
  hours,
  payment,
  confirmation,
  onDetailsClick,
}: ActivityCardProps) {
  const formattedDate = formatActivityDate(date);
  const day = activityDayNumber(date);
  const weekDay = activityWeekdayShort(date);
  const hasMeta = Boolean(hours || payment || confirmation);

  return (
    <button 
      type="button"
      onClick={onDetailsClick}
      className={`${styles.activity}`}
    >
      <div className={styles.content}>
        <div
          className={styles.date}
          style={color ? colorVars(color) : undefined}
        >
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

          {/* Meta del historial: horas, confirmación y pago (opcional). */}
          {hasMeta && (
            <div className={styles.meta}>
              {hours && (
                <span className={styles.meta__item}>
                  <Clock size={13} />
                  <span>{hours}</span>
                </span>
              )}
              {confirmation && (
                <span
                  className={`${styles.chip} ${confirmationClass(confirmation.tone)}`}
                >
                  {confirmation.label}
                </span>
              )}
              {payment && (
                <span className={styles.meta__item}>
                  <Wallet size={13} />
                  <span>{payment}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
