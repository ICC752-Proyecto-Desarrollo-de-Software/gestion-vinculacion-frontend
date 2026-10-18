"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import LaboranteDashboard from "./_components/LaboranteDashboard";
import CoordinadorDashboard from "./_components/CoordinadorDashboard";

export default function DashboardPage() {
  const { session, status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-slate-500">Cargando panel…</p>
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
