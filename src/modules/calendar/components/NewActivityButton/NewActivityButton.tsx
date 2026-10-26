import styles from "./NewActivityButton.module.css";
import shared from "@/styles/shared.module.css";

export default function NewActivityButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button type="button" className={`${shared["btn-primary"]} ${styles["activity-new"]}`} onClick={onClick}>
      <span aria-hidden="true">+</span>
      <p>Nueva Actividad</p>
    </button>
  );
}
