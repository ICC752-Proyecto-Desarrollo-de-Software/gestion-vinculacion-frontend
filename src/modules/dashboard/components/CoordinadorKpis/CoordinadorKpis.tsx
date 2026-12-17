import type { ElementType } from "react";
import { GraduationCap, MapPin, UserCheck } from "lucide-react";
import Kpi, { type KpiDelta } from "@/components/ui/Kpi/Kpi";

import styles from "./CoordinadorKpis.module.css";

type KpiMetric = {
  title: string;
  value: number;
  icon: ElementType;
  delta: KpiDelta;
};

/**
 * Tarjetas KPI del inicio del coordinador.
 *
 * **Valores y deltas hardcodeados, sin endpoint**: son datos de ejemplo de
 * sprint, no métricas reales. El delta muestra la variación porcentual
 * contra el mes anterior (`value` + `previous`) en los 3 estados:
 * positivo, negativo y neutro. Si algún día hay un servicio de métricas,
 * la consulta vive en el `api/` del módulo de dominio correspondiente
 * (contrato: `value` + `previous` en una sola respuesta) y este
 * componente solo las renderiza.
 */
const metricsData: KpiMetric[] = [
  {
    title: "Colegios visitados",
    value: 24,
    icon: GraduationCap,
    delta: { value: 24, previous: 21, direction: "positive", label: "VS mes anterior" },
  },
  {
    title: "Comunas visitadas",
    value: 10,
    icon: MapPin,
    delta: { value: 10, previous: 10, direction: "neutral", label: "VS mes anterior" },
  },
  {
    title: "Laborantes activos",
    value: 300,
    icon: UserCheck,
    delta: { value: 300, previous: 312, direction: "negative", label: "VS mes anterior" },
  },
];

export default function CoordinadorKpis() {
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
