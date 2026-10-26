"use client";

/**
 * Hook que consulta `GET /student-staff/me` para saber si el laborante
 * autenticado ya tiene perfil de registro.
 *
 * Lo usan el `PostLoginRedirect` (elegir a dónde redirigir tras iniciar
 * sesión, en la capa `app`) y el `OnboardingGate` (no mostrar el formulario
 * a quien ya registró).
 *
 * Estados:
 *  - `idle`   : aún no se ejecutó (deshabilitado o sin usuario).
 *  - `loading`: petición en curso.
 *  - `ready`  : respondió; `profileStatus` tiene el estado del laborante.
 *  - `error`  : falló la red o el backend. El caller trata `error` como
 *    `sin_perfil` (mostrar el formulario): no se bloquea el acceso por un
 *    problema de verificación y el 409 de duplicado sigue protegiendo
 *    contra registros repetidos.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "../api";
import type { StaffProfileStatus } from "../types/student-profile";

/** Fase de la verificación de estado del laborante. */
export type StaffCheckState = "idle" | "loading" | "ready" | "error";

type StaffProfileCheck = {
  /** Fase actual de la consulta. */
  state: StaffCheckState;
  /** Estado del perfil; solo confiable en `state === "ready"`. */
  profileStatus: StaffProfileStatus | null;
};

/**
 * Ejecuta (una vez) la consulta de estado del laborante autenticado.
 *
 * @param enabled - `false` mientras no haya sesión con rol laborante
 *   (la consulta no se dispara y el estado queda en `idle`).
 */
export function useStaffProfileCheck(enabled: boolean): StaffProfileCheck {
  const { user } = useAuth();
  const [state, setState] = useState<StaffCheckState>("idle");
  const [profileStatus, setProfileStatus] = useState<StaffProfileStatus | null>(null);
  const started = useRef(false);

  const execute = useCallback(async () => {
    if (!user) return;
    setState("loading");
    try {
      const me = await studentStaffApi.getMyStaffProfile(user);
      console.log("[onboarding] estado del laborante", me.status); // TEMP: observar estado
      setProfileStatus(me.status);
      setState("ready");
    } catch (err) {
      console.warn("[onboarding] no se pudo verificar el estado del laborante", err);
      setState("error");
    }
  }, [user]);

  useEffect(() => {
    if (!enabled || !user || started.current) return;
    started.current = true;
    void execute();
  }, [enabled, user, execute]);

  return { state, profileStatus };
}
