import LaboranteRequestList from "@/modules/student-staff/components/LaboranteRequestList/LaboranteRequestList";
import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

export default function SolicitudesPage() {
  return (
    <div>
      <h1 className={`${styles.title} ${shared["page__title"]}`}>Solicitudes</h1>
      <LaboranteRequestList />
    </div>
  );
}
