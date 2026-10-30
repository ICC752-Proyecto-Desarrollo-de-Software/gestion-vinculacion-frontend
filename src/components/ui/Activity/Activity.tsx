import { Calendar as CalendarIcon } from "lucide-react";
import styles from "./Activity.module.css";
import shared from "@/styles/shared.module.css";

interface ActivityCardProps {
  date: string;
  title: string;
  onDetailsClick?: () => void;
}

export default function ActivityCard({
  date,
  title,
  onDetailsClick,
}: ActivityCardProps) {
  return (
    <div className={`${shared["card"]} ${styles["activity-card"]}`}>
      <div className={styles["activity-card__content"]}>
        <div className={styles["activity-card__badge"]}>
          <CalendarIcon size={13} />
          <span>{date}</span>
        </div>
        <h4 className={styles["activity-card__title"]}>{title}</h4>
      </div>
      <button
        type="button"
        onClick={onDetailsClick}
        className={`${shared["btn-secondary"]} ${shared["btn--sm"]} ${styles["activity-card__button"]}`}
      >
        Ver detalles
      </button>
    </div>
  );
}
