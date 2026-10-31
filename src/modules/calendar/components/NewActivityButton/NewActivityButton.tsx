import styles from "./NewActivityButton.module.css";
import shared from "@/styles/shared.module.css";
import { Plus } from "lucide-react";

export default function NewActivityButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button type="button" className={`${shared["btn-primary"]} ${shared["btn--icon"]} ${styles["activity-new"]}`} onClick={onClick}>
      <Plus size={24} />
      <p>Crear Actividad</p>
    </button>
  );
}
