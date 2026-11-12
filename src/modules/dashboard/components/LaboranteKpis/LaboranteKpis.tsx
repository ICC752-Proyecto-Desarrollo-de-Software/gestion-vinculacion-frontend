import type { ElementType } from "react";
import { ClipboardCheck, Clock, Wallet } from "lucide-react";
import Kpi, { type KpiDelta } from "@/components/ui/Kpi/Kpi";

import styles from "./LaboranteKpis.module.css";

type KpiMetric = {
  title: string;
  value: string;
  icon: ElementType;
  delta: KpiDelta;
};

/**
 * Tarjetas KPI del inicio del laborante.
 *
 * **Valores y deltas hardcodeados, sin endpoint**: son datos de ejemplo de
 * sprint, no métricas reales (misma estrategia que `CoordinadorKpis`).
 *
 * Métricas planeadas (próximo paso, con backend/mock):
 *  - Actividades asistidas: cantidad de actividades con `attended === true`
 *    en el mes seleccionado (`attended: null` no cuenta).
 *  - Horas cumplidas: Σ `end − start` de esas actividades, en horas.
 *  - Ingresos devengados: Σ `activity_payment` de asistidas (monto plano
 *    por actividad; el backend no expone tarifa horaria).
 *
 * El delta compara contra el mes anterior (`value` + `previous` en una sola
 * respuesta, contrato ya documentado en `CoordinadorKpis`): porcentual con
 * `previous > 0`, absoluto con `previous = 0`. "Subir es bueno" en los 3
 * KPIs, así que `direction` lo decide la capa de datos por el signo.
 */
const metricsData: KpiMetric[] = [
  {
    title: "Actividades asistidas",
    value: (8).toLocaleString("es-CL"),
    icon: ClipboardCheck,
    delta: { value: 8, previous: 6, direction: "positive", label: "VS mes anterior" },
  },
  {
    title: "Total de horas cumplidas",
    value: (42.5).toLocaleString("es-CL", { maximumFractionDigits: 1 }),
    icon: Clock,
    delta: { value: 42.5, previous: 36, direction: "positive", label: "VS mes anterior" },
  },
  {
    title: "Ingresos devengados",
    value: (150000).toLocaleString("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }),
    icon: Wallet,
    delta: { value: 150000, previous: 120000, direction: "positive", label: "VS mes anterior" },
  },
];

export default function LaboranteKpis() {
  return (
    <div className={styles.block}>
      <div className={styles.kpis}>
        {metricsData.map((metric) => (
          <Kpi
            key={metric.title}
            title={metric.title}
            value={metric.value}
            icon={metric.icon}
            delta={metric.delta}
          />
        ))}
      </div>
    </div>
  );
}
