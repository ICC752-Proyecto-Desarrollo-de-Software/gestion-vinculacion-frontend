"use client";

/**
 * Bloquea el flujo de onboarding cuando el laborante ya registró su perfil.
 *
 * Consulta `GET /student-staff/me` antes de renderizar los pasos del
 * formulario:
 *  - `"sin_perfil"` → deja pasar (el formulario corresponde).
 *  - `pendiente|aprobado|rechazado` → redirige al dashboard y limpia el
 *    borrador guardado en localStorage (restos de un intento anterior).
 *  - error (red/backend) → deja pasar igual que `sin_perfil`: no se bloquea
 *    el registro por un problema de verificación; si realmente ya registró,
 *    el 409 de duplicado lo frenará al enviar el paso 3.
 *
 * Va dentro de `OnboardingProvider` (necesita `clearDraft`) y, a su vez,
 * dentro de `AuthGuard` (rol laborante).
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useOnboarding } from "../providers/onboarding-provider";
import { useStaffProfileCheck } from "../hooks/useStaffProfileCheck";

export default function OnboardingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { status, session } = useAuth();
  const { clearDraft } = useOnboarding();
  const enabled = status === "authenticated" && session?.role === "laborante";

  const { state, profileStatus } = useStaffProfileCheck(enabled);

  useEffect(() => {
    if (state !== "ready" || !profileStatus) return;
    if (profileStatus === "sin_perfil") return;
    // Ya registró: fuera del formulario y sin borrador viejo.
    clearDraft();
    router.replace("/");
  }, [state, profileStatus, clearDraft, router]);

  // `error` (sin estado conocible) y `ready` + sin_perfil → formulario.
  if (state === "error") return <>{children}</>;
  if (state === "ready" && (!profileStatus || profileStatus === "sin_perfil")) {
    return <>{children}</>;
  }

  // idle / loading / ready con perfil existente (esperando el redirect).
  return <p>Cargando…</p>;
}
