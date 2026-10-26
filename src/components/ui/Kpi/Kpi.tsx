import React from "react";
import styles from "./Kpi.module.css";
import shared from "@/styles/shared.module.css";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
}

export default function Kpi({ title, value, icon: Icon }: MetricCardProps) {
  return (
    <div className={`${shared["card"]} ${styles["kpi"]}`}>
      <div className={styles["kpi__header"]}>
        <span className={styles["kpi__title"]}>{title}</span>
        <div className={styles["kpi__icon"]}>
          <Icon size={20} />
        </div>
      </div>
      <div className={styles["kpi__value-wrap"]}>
        <span className={styles["kpi__value"]}>{value}</span>
      </div>
    </div>
  );
}
