"use client";

/**
 * Hook de invitaciones de una actividad (vista coordinador).
 *
 * Consulta `GET /application-call/invitations/activity/{activity_id}` cada vez
 * que cambia `activityId` (o al refrescar). Con `activityId` nulo no consulta
 * nada: la vista lo pasa cuando el usuario abre una actividad concreta.
 *
 * Solo coordinadores; el 403/404 del backend se expone en `error`.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { invitationsApi } from "../api";
import type { Invitation } from "../api";

type UseActivityInvitationsResult = {
  /** Invitaciones de la actividad consultada (vacío sin actividad/sesión). */
  invitations: Invitation[];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite la consulta actual. */
  refresh: () => Promise<void>;
};

export function useActivityInvitations(
  activityId: string | null,
): UseActivityInvitationsResult {
  const { user } = useAuth();

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchByActivity = useCallback(async () => {
    if (!user || !activityId) {
      setInvitations([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await invitationsApi.listByActivity(user, activityId);
      setInvitations(data);
    } catch (err: unknown) {
      console.error("Error al cargar invitaciones de la actividad:", err);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las invitaciones de la actividad.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, activityId]);

  useEffect(() => {
    void fetchByActivity();
  }, [fetchByActivity]);

  const refresh = useCallback(async () => {
    await fetchByActivity();
  }, [fetchByActivity]);

  return { invitations, loading, error, refresh };
}
