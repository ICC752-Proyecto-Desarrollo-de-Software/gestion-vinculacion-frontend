import 
  LaboranteRequestList, 
  { type LaboranteRequest} 
from "@/modules/student-staff/components/LaboranteRequestList/LaboranteRequestList";
import shared from "@/styles/shared.module.css";

const mockRequests: LaboranteRequest[] = [
  {
    id: "1",
    name: "Ana María López",
    email: "ana.lopez@ufro.cl",
  },
  {
    id: "2",
    name: "Carlos Torres",
    email: "carlos.torres@ufro.cl",
  },
  {
    id: "3",
    name: "María José Riquelme",
    email: "maria.riquelme@ufro.cl",
  },
];

export default function SolicitudesPage() {
  return (
    <>
      <h1 className={shared["page__title"]}>Solicitudes</h1>
      <LaboranteRequestList requests={mockRequests} />
    </>
  );
}
