"use client";

/**
 * Eliminación de una actividad desde `ActivityDetail`.
 *
 * Concentra `deleting`, el error de la acción (`actionError`) y el flujo
 * completo: confirmación → `activitiesApi.remove` → notificar a los
 * listados → cerrar el side sheet. En fallo se conserva el sheet y el
 * mensaje queda en `actionError` para que la UI lo pinte.
 */
import { useEffect, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "@/modules/activities/api";
import { canDeleteActivity } from "@/modules/activities/lib/capabilities";
import { notifyActivitiesChanged } from "@/modules/activities/lib/events";
import type { Activity } from "@/modules/activities/types/activity";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";

interface UseActivityDeleteOptions {
  activity: Activity | null;
}

export function useActivityDelete({ activity }: UseActivityDeleteOptions) {
  const { user } = useAuth();
  const { closeActivityDetail } = useActivityDetail();
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activityId = activity?.id;

  // El error de una actividad no debe verse en la siguiente.
  useEffect(() => {
    setActionError(null);
  }, [activityId]);

  const deletable = activity ? canDeleteActivity(activity) : false;

  const handleDeleteActivity = async () => {
    if (!user || !activity || activity.id == null || deleting || !deletable) return;

    const warning =
      "¿Eliminar la actividad? Se cancelará, se quitará del calendario y no podrá deshacerse desde la aplicación.";

    if (!window.confirm(warning)) return;

    setActionError(null);
    setDeleting(true);
    try {
      await activitiesApi.remove(user, String(activity.id));
      notifyActivitiesChanged();
      closeActivityDetail();
    } catch (err: unknown) {
      console.error("Error al eliminar la actividad:", err);
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar la actividad.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return { deleting, actionError, deletable, handleDeleteActivity };
}
