import styles from "./NewActivityButton.module.css";

export default function NewActivityButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button type="button" className={styles["activity-new"]} onClick={onClick}>
      <span aria-hidden="true">+</span>
      <p>Nueva Actividad</p>
    </button>
  );
}
