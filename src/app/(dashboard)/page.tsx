"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import LaboranteDashboard from "./_components/LaboranteDashboard";
import CoordinadorDashboard from "./_components/CoordinadorDashboard";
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

  // Renderizado condicional según el rol del usuario autenticado
  if (session?.role === "coordinador") {
    return <CoordinadorDashboard />;
  }

  // Por defecto para rol "laborante"
  return <LaboranteDashboard />;
}
