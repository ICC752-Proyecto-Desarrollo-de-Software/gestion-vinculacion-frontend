import styles from "./page.module.css";
import LaboranteRequestList, {
  type LaboranteRequest,
} from "@/modules/users/components/LaboranteRequestList/LaboranteRequestList";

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
    <div className={styles["page"]}>
      <h1 className={styles["page__title"]}>Solicitudes</h1>
      <LaboranteRequestList requests={mockRequests} />
    </div>
  );
}
