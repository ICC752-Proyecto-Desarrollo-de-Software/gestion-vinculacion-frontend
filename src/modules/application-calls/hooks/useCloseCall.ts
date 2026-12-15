"use client";

/**
 * Cierre explícito de una convocatoria (`closeCall` → `PATCH` masivo con
 * `selected_ids: []`): confirmación previa, estado «Cerrando…» y manejo de
 * errores (409 = ya cerrada, con refresh para sincronizar el listado).
 *
 * Compartido por `CoordinadorInvitations` (tarjeta de «Convocatorias e
 * Invitaciones») y `ActivityDetail` (pestaña «Convocatoria»): la lógica es
 * idéntica en ambos consumidores.
 */
import { useState } from "react";

import { hasStatus } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi } from "../api";

interface UseCloseCallOptions {
  /** Repite la consulta de convocatorias tras cerrar (o ante un 409). */
  refresh: () => Promise<void> | void;
}

const CLOSE_CONFIRMATION =
  "¿Cerrar la convocatoria? Las postulaciones aceptadas que no hayan sido " +
  "aprobadas pasarán a lista de espera. Esta acción no se puede deshacer.";

export function useCloseCall({ refresh }: UseCloseCallOptions) {
  const { user } = useAuth();
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Pide confirmación y cierra; `true` si el cierre tuvo éxito. */
  const closeCall = async (idCall: number): Promise<boolean> => {
    if (!user || closing) return false;

    const confirmed = window.confirm(CLOSE_CONFIRMATION);
    if (!confirmed) return false;

    setError(null);
    setClosing(true);
    try {
      await applicationCallsApi.closeCall(user, idCall);
      await refresh();
      return true;
    } catch (err: unknown) {
      console.error("Error al cerrar la convocatoria:", err);
      if (hasStatus(err, 409)) {
        setError("La convocatoria ya fue cerrada previamente.");
        await refresh();
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cerrar la convocatoria.",
        );
      }
      return false;
    } finally {
      setClosing(false);
    }
  };

  return { closing, error, closeCall, clearError: () => setError(null) };
}
