"use client";

/**
 * Limpia el borrador del formulario cuando el laborante ya registró su perfil.
 *
 * El enrutamiento ya no vive aquí: `AuthGuard` consulta
 * `GET /student-staff/me` (compartido vía `StaffStatusProvider`) y manda a
 * cada laborante a su ruta (`sin_perfil` → `/paso-1`, `pendiente|rechazado`
 * → `/status`, `aprobado` → `/`). Este componente solo se asegura de que
 * quien ya registró no arrastre restos de un intento anterior en
 * localStorage, y deja pasar a los hijos (la página que corresponda según
 * el estado, incluida `/status`).
 *
 * Si la consulta falla (`state === "error"`) no toca el borrador: sin estado
 * conocible no se asume nada; si realmente ya registró, el 409 de duplicado
 * lo frenará al enviar el paso 3.
 *
 * Va dentro de `OnboardingProvider` (necesita `clearDraft`) y, a su vez,
 * dentro de `AuthGuard` (rol laborante).
 */

import { useEffect } from "react";
import { useOnboarding } from "../providers/onboarding-provider";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";

export default function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { clearDraft } = useOnboarding();
  const { state, profileStatus } = useStaffStatus();

  useEffect(() => {
    if (state !== "ready" || !profileStatus) return;
    if (profileStatus === "sin_perfil") return;
    // Ya registró: sin borrador viejo que arrastrar.
    clearDraft();
  }, [state, profileStatus, clearDraft]);

  return <>{children}</>;
}
