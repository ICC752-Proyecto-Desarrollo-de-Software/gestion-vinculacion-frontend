import type { ElementType } from "react";
import { ClipboardCheck, Clock, Wallet } from "lucide-react";
import Kpi, { type KpiDelta } from "@/components/ui/Kpi/Kpi";
import { useLaboranteKpis } from "@/modules/dashboard/hooks/useLaboranteKpis";

import shared from "@/styles/shared.module.css";
import styles from "./LaboranteKpis.module.css";

type KpiMetric = {
  title: string;
  /** Valor ya formateado para mostrar. */
  value: string;
  icon: ElementType;
  delta?: KpiDelta;
};

/** Conteo sin decimales (`8`). */
function formatCount(value: number): string {
  return value.toLocaleString("es-CL");
}

/** Horas con 1 decimal es-CL (`42,5`). */
function formatHours(value: number): string {
  return value.toLocaleString("es-CL", { maximumFractionDigits: 1 });
}

/** Pesos chilenos sin decimales (`$150.000`). */
function formatClp(value: number): string {
  return value.toLocaleString("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  });
}

/** Punto de carga/fallo compartido con el resto del dashboard. */
function StatusMessage({ children }: { children: React.ReactNode }) {
  return <p className={`${shared.card} ${styles.status}`}>{children}</p>;
}

/**
 * Tarjetas KPI del inicio del laborante.
 *
 * Datos de `GET /reports/my-kpis` (vía `useLaboranteKpis`): el backend ya
 * aplica las reglas de RF-19 (solo asistencia confirmada, mes en Santiago,
 * canceladas excluidas) y devuelve el mes consultado + el anterior en una
 * sola respuesta. El delta es porcentual con `previous > 0` y absoluto con
 * `previous = 0` (lo resuelve `Kpi`); "subir es bueno" en los 3 KPIs.
 */
export default function LaboranteKpis() {
  const { kpis, loading, error } = useLaboranteKpis();

  if (loading && !kpis) {
    return (
      <div className={styles.block}>
        <StatusMessage>Cargando KPIs…</StatusMessage>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.block}>
        <StatusMessage>{error}</StatusMessage>
      </div>
    );
  }

  const metrics: KpiMetric[] = kpis
    ? [
        {
          title: "Actividades asistidas",
          value: formatCount(kpis.activities.value),
          icon: ClipboardCheck,
          delta: kpis.activities.delta,
        },
        {
          title: "Total de horas cumplidas",
          value: formatHours(kpis.hours.value),
          icon: Clock,
          delta: kpis.hours.delta,
        },
        {
          title: "Ingresos devengados",
          value: formatClp(kpis.income.value),
          icon: Wallet,
          delta: kpis.income.delta,
        },
      ]
    : [];

  return (
    <div className={styles.block}>
      <div className={styles.kpis}>
        {metrics.map((metric) => (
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
