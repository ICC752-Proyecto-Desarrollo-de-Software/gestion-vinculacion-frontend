import { Clock, UserCheck, Wallet } from "lucide-react";

import Kpi from "@/components/ui/Kpi/Kpi";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";
import { formatClp, formatHours } from "@/modules/reports/lib/reports";

import styles from "./ReportSummary.module.css";

interface ReportSummaryProps {
  /** `total_staff` del backend. */
  totalStaff: number;
  /** `total_hours` del backend. */
  totalHours: number;
  /** `total_payment_clp` del backend. */
  totalPaymentClp: number;
  /** Muestra tarjetas de carga en lugar de valores. */
  loading?: boolean;
}

/**
 * Resumen del periodo: laborantes con asistencia, horas y monto global.
 *
 * Los valores vienen calculados por el backend; aquí solo se formatean.
 */
export default function ReportSummary({
  totalStaff,
  totalHours,
  totalPaymentClp,
  loading = false,
}: ReportSummaryProps) {
  if (loading) {
    return (
      <div
        className={styles.summary}
        role="status"
        aria-label="Cargando resumen del reporte"
      >
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={`${shared["card"]} ${styles.skeletonCard}`}
            aria-hidden="true"
          >
            <Skeleton width="40%" height="0.875rem" />
            <Skeleton width="70%" height="2rem" radius="0.75rem" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.summary} aria-live="polite">
      <Kpi
        title="Laborantes con asistencia"
        value={totalStaff}
        icon={UserCheck}
      />
      <Kpi
        title="Horas totales"
        value={formatHours(totalHours)}
        icon={Clock}
      />
      <Kpi
        title="Monto total a liquidar"
        value={formatClp(totalPaymentClp)}
        icon={Wallet}
      />
    </div>
  );
}
