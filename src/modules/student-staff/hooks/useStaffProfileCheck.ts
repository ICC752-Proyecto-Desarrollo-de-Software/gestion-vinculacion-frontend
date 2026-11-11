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
 *    "sin estado conocible": no se bloquea el acceso por un problema de
 *    verificación y el 409 de duplicado sigue protegiendo contra registros
 *    repetidos.
 *
 * `refresh()` reconsulta el backend; se usa cuando el estado puede haber
 * cambiado sin recargar la página (p. ej. tras crear el perfil en el paso 3).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "../api";
import { StaffProfileStatus } from "../types/student-profile";


/** Fase de la verificación de estado del laborante. */
export type StaffCheckState = "idle" | "loading" | "ready" | "error";

type StaffProfileCheck = {
  /** Fase actual de la consulta. */
  state: StaffCheckState;
  /** Estado del perfil; solo confiable en `state === "ready"`. */
  profileStatus: StaffProfileStatus | null;
  /**
   * Vuelve a consultar `GET /student-staff/me`.
   *
   * @returns El estado fresco, o `null` si la consulta falló (en ese caso
   *   `state` queda en `"error"`).
   */
  refresh: () => Promise<StaffProfileStatus | null>;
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

  const execute = useCallback(async (): Promise<StaffProfileStatus | null> => {
    if (!user) return null;
    setState("loading");
    try {
      const me = await studentStaffApi.getMyStaffProfile(user);
      console.log("[onboarding] estado del laborante", me.status); // TEMP: observar estado
      setProfileStatus(me.status);
      setState("ready");
      return me.status;
    } catch (err) {
      console.warn("[onboarding] no se pudo verificar el estado del laborante", err);
      setState("error");
      return null;
    }
  }, [user]);

  useEffect(() => {
    if (!enabled || !user || started.current) return;
    started.current = true;
    void execute();
  }, [enabled, user, execute]);

  // Sin sesión (o rol distinto de laborante): olvida el estado anterior. La
  // instancia vive en el layout raíz y no se desmonta entre sesiones, así que
  // sin este reinicio un segundo inicio de sesión leería el estado viejo.
  useEffect(() => {
    if (enabled) return;
    started.current = false;
    setState("idle");
    setProfileStatus(null);
  }, [enabled]);

  return { state, profileStatus, refresh: execute };
}
