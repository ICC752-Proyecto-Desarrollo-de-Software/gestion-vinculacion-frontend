import React from "react";
import styles from "./Kpi.module.css";
import shared from "@/styles/shared.module.css";

/** Comparación opcional (p. ej. vs mes anterior) mostrada bajo el valor. */
export type KpiDelta = {
  /** Valor actual de la métrica (mismo que la tarjeta; el delta queda autónomo). */
  value: number;
  /**
   * Valor del periodo anterior. Con `> 0` se muestra la variación
   * porcentual; con `0` o ausente, el cambio absoluto (un mes sin
   * comparación previa no permite dividir).
   */
  previous?: number;
  /**
   * Semántica del cambio decidida por la capa de datos (no se infiere del
   * signo): una métrica donde bajar es bueno define `positive` con valor negativo.
   */
  direction: "positive" | "negative" | "neutral";
  /** Contexto de la comparación, p. ej. «VS mes anterior». */
  label?: string;
};

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  /** Cambio contra el periodo anterior; sin dato no se renderiza la fila. */
  delta?: KpiDelta;
}

/** Formatea una variación porcentual con signo y coma decimal es-CL (`+14,3%`, `0%`). */
function formatPercent(change: number): string {
  const abs = Math.abs(change).toLocaleString("es-CL", {
    maximumFractionDigits: 1,
  });
  if (change > 0) return `⏶ ${abs}%`;
  if (change < 0) return `⏷ ${abs}%`;
  return `${abs}%`;
}

/** Cambio absoluto con signo (`+24`, `-3`, `0`). */
function formatAbsolute(change: number): string {
  return `${change > 0 ? "+" : ""}${change}`;
}

export default function Kpi({ title, value, icon: Icon, delta }: MetricCardProps) {
  const deltaText =
    delta == null
      ? null
      : delta.previous != null && delta.previous > 0
        ? formatPercent(((delta.value - delta.previous) / delta.previous) * 100)
        : formatAbsolute(delta.value - (delta.previous ?? 0));

  return (
    <div className={`${shared["card"]} ${styles["kpi"]}`}>
      <div className={styles["kpi__header"]}>
        <div className={styles["kpi__icon"]}>
          <Icon size={20} />
        </div>
        <span className={styles["kpi__title"]}>{title}</span>
      </div>
      <div className={styles["kpi__value-wrap"]}>
        <span className={styles["kpi__value"]}>{value}</span>
        {delta && deltaText && (
          <span
            className={`${styles["kpi__delta"]} ${styles[`kpi__delta--${delta.direction}`]}`}
          >
            <span className={styles["kpi__delta-value"]}>{deltaText}</span>
            {delta.label && (
              <span className={styles["kpi__delta-label"]}>{delta.label}</span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
