import shared from "@/styles/shared.module.css";
import LineaTiempoView from "@/modules/activities/components/LineaTiempoView/LineaTiempoView";
import styles from "./page.module.css";

/**
 * Línea de tiempo de las actividades (solo coordinador).
 *
 * El título es server component y la vista (rango, filtros y listado
 * compartido con `/historial`) es cliente: `LineaTiempoView`, que vive en
 * `modules/activities/components/` (aquí solo va el page).
 */
export default function LineaTiempoPage() {
  return (
    <div>
      <h1 className={`${shared["page__title"]} ${styles.title}`}>Línea de Tiempo</h1>
      <LineaTiempoView />
    </div>
  );
}
