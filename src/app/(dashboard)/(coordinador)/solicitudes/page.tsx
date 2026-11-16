import LaboranteRequestList from "@/modules/student-staff/components/LaboranteRequestList/LaboranteRequestList";
import shared from "@/styles/shared.module.css";

export default function SolicitudesPage() {
  return (
    <div>
      <h1 className={shared["page__title"]}>Solicitudes</h1>
      <LaboranteRequestList />
    </div>
  );
}
