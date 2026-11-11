"use client";

/**
 * Comparte el estado del perfil del laborante (`GET /student-staff/me`)
 * con toda la aplicación.
 *
 * Se monta una sola vez en el layout raíz (`app/layout.tsx`), así que la
 * petición se hace **una vez por sesión** y de este valor beben:
 *  - `LoginForm` y `PostLoginRedirect`, para enrutar tras iniciar sesión,
 *  - `AuthGuard`, para enrutar (formulario / `/status` / dashboard),
 *  - `OnboardingGate`, para limpiar el borrador de quien ya registró,
 *  - la página `/status`, para mostrar "pendiente" o "rechazado",
 *  - `paso-3`, para refrescar el estado después de crear el perfil.
 *
 * Evita que cada uno repita la petición (y que sus respuestas se contradigan).
 *
 * Solo monta la consulta cuando hay sesión con rol `laborante`; los
 * coordinadores quedan en `idle` y no generan llamadas.
 */

import { createContext, useContext } from "react";
import { useAuth } from "./auth-provider";

import { StaffProfileStatus } from "@/modules/student-staff/types/student-profile";
import { StaffCheckState, useStaffProfileCheck } from "@/modules/student-staff/hooks/useStaffProfileCheck";


/** Valor que expone el contexto. */
export type StaffStatusValue = {
  /** Fase de la consulta de estado. */
  state: StaffCheckState;
  /** Estado del perfil; solo confiable en `state === "ready"`. */
  profileStatus: StaffProfileStatus | null;
  /** Vuelve a consultar `GET /student-staff/me`; ver `useStaffProfileCheck`. */
  refresh: () => Promise<StaffProfileStatus | null>;
};

const StaffStatusContext = createContext<StaffStatusValue>({
  state: "idle",
  profileStatus: null,
  refresh: async () => null,
});

/**
 * Hook para leer el estado del perfil del laborante dentro de un `AuthGuard`.
 *
 * @example
 * const { state, profileStatus } = useStaffStatus();
 * if (state === "ready" && profileStatus === "pendiente") { ... }
 */
export const useStaffStatus = () => useContext(StaffStatusContext);

/**
 * Envuelve los hijos con el estado del perfil del laborante autenticado.
 *
 * No hace nada (queda en `idle`) si no hay sesión o el rol no es `laborante`.
 */
export function StaffStatusProvider({ children }: { children: React.ReactNode }) {
  const { status, session } = useAuth();
  const enabled = status === "authenticated" && session?.role === "laborante";
  const value = useStaffProfileCheck(enabled);

  return (
    <StaffStatusContext.Provider value={value}>
      {children}
    </StaffStatusContext.Provider>
  );
}
