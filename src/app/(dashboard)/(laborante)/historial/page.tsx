import ActivityHistory from "@/modules/activities/components/ActivityHistory/ActivityHistory";
import shared from "@/styles/shared.module.css";
import styles from "./page.module.css";

/**
 * Historial de actividades del laborante: listado de actividades asistidas
 * con filtros de nombre, rango de fechas, tipo, orden y estado de
 * confirmación (`ActivityHistory` trae los datos y los entrega al listado
 * compartido `ActivityTimelineList`, que resuelve filtros y tarjetas).
 */
export default function HistorialPage() {
  return (
    <div>
      <h1 className={`${shared["page__title"]} ${styles.title} `}>Historial de Actividades</h1>
      <ActivityHistory />
    </div>
  );
}
