"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import LaboranteDashboard from "@/modules/dashboard/components/LaboranteDashboard/LaboranteDashboard";
import CoordinadorDashboard from "@/modules/dashboard/components/CoordinadorDashboard/CoordinadorDashboard";
import styles from "./page.module.css";

export default function DashboardPage() {
  const { session } = useAuth();

  // El `AuthGuard` del layout solo monta children con la sesión resuelta:
  // aquí `session` siempre existe (no hay estado de carga propio).
  const DashboardContent =
    session?.role === "coordinador" ? <CoordinadorDashboard /> : <LaboranteDashboard />;

  return <div className={styles.page}>{DashboardContent}</div>;
}
