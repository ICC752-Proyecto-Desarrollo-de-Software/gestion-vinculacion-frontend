"use client";

/**
 * Capacidad y guardado de la edición de una actividad desde `ActivityDetail`.
 *
 * La apertura del editor vive en una hoja apilada (`useActivityEditSheet`);
 * aquí solo queda la capacidad `canEditActivity` y el PATCH vía
 * `activitiesApi.update`, compartido por esa hoja.
 */
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { activitiesApi } from "@/modules/activities/api";
import { canEditActivity } from "@/modules/activities/lib/capabilities";
import { notifyActivitiesChanged } from "@/modules/activities/lib/events";
import type { Activity } from "@/modules/activities/types/activity";

interface UseActivityEditOptions {
  activity: Activity | null;
  refresh: () => Promise<void>;
}

export function useActivityEdit({ activity, refresh }: UseActivityEditOptions) {
  const { user } = useAuth();

  const editable = activity ? canEditActivity(activity) : false;

  const handleUpdateActivity = async (updated: Activity) => {
    if (!user) throw new Error("Sesión requerida para editar la actividad.");
    if (!editable || !activity) return;

    await activitiesApi.update(user, String(activity.id), updated);
    await refresh();
    notifyActivitiesChanged();
  };

  return {
    editable,
    handleUpdateActivity,
  };
}
