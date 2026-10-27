import { Plus } from "lucide-react";
import styles from "./AnotationsSection.module.css";
import shared from "@/styles/shared.module.css";

interface Anotacion {
  id: number;
  texto: string;
}

interface AnotacionesSectionProps {
  anotaciones: Anotacion[];
  onDelete: (id: number) => void;
  onAddClick: () => void;
}

export default function AnotacionesSection({
  anotaciones,
  onDelete,
  onAddClick,
}: AnotacionesSectionProps) {
  return (
    <div className={styles["annotations-section"]}>
      <h3 className={styles["annotations-section__title"]}>Anotaciones</h3>

      <div className={styles["annotations-section__list"]}>
        {anotaciones.map((nota) => (
          <div key={nota.id} className={styles["annotations-section__item"]}>
            <p className={styles["annotations-section__text"]}>{nota.texto}</p>
            <button
              type="button"
              onClick={() => onDelete(nota.id)}
              className={styles["annotations-section__delete"]}
              aria-label="Cerrar anotación"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAddClick}
        className={`${shared["btn-primary"]} ${styles["annotations-section__button"]}`}
      >
        <span>Añadir anotación</span>
        <Plus size={16} />
      </button>
    </div>
  );
}
