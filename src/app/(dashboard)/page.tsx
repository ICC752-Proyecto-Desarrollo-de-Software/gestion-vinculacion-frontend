"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import LaboranteDashboard from "@/modules/dashboard/components/LaboranteDashboard/LaboranteDashboard";
import CoordinadorDashboard from "@/modules/dashboard/components/CoordinadorDashboard/CoordinadorDashboard";
import styles from "./page.module.css";

export default function DashboardPage() {
  const { session, status } = useAuth();

  if (status === "loading") {
    return (
      <div className={styles["dashboard-page__loading"]}>
        <p className={styles["dashboard-page__loading-text"]}>Cargando panel…</p>
      </div>
    );
  }

  const DashboardContent =
    session?.role === "coordinador" ? <CoordinadorDashboard /> : <LaboranteDashboard />;

  return <div className={styles.page}>{DashboardContent}</div>;
}
