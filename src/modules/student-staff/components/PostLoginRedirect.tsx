"use client";

/**
 * Decide a dónde va el usuario tras autenticarse.
 *
 * Vive en la capa `app` (no en `modules/auth`) porque decide el destino con
 * dos datos transversales: la sesión de `auth` y el estado del perfil que
 * publica `StaffStatusProvider` (`GET /student-staff/me`, montado en el
 * layout raíz). Así `auth` no importa `student-staff` y no se crea un ciclo
 * de dependencias.
 *
 * Reglas:
 *  - rol distinto de laborante (coordinador u otro) → `/` (dashboard).
 *  - laborante sin perfil (`sin_perfil`) o con la verificación caída →
 *    `/paso-1` (si ya registró, el 409 de duplicado frena el envío).
 *  - laborante con perfil registrado → `/`.
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";

export default function PostLoginRedirect() {
  const router = useRouter();
  const { status, session } = useAuth();

  const isLaborante = status === "authenticated" && session?.role === "laborante";

  // Laborantes: la ruta depende de si ya tienen perfil registrado
  // (GET /student-staff/me) → "sin_perfil" = formulario; si no, al dashboard.
  // Lee el estado compartido de `StaffStatusProvider` (layout raíz): no
  // dispara una consulta propia.
  const check = useStaffStatus();

  useEffect(() => {
    if (status !== "authenticated") return;

    if (!isLaborante) {
      router.replace("/");
      return;
    }
    if (check.state === "error") {
      // Sin estado conocible (red/caída): al formulario.
      router.replace("/paso-1");
      return;
    }
    if (check.state !== "ready" || !check.profileStatus) return;
    router.replace(check.profileStatus === "sin_perfil" ? "/paso-1" : "/");
  }, [status, isLaborante, check.state, check.profileStatus, router]);

  // No renderiza nada: solo redirige.
  return null;
}
