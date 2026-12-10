"use client";

/**
 * Edición inline de una actividad desde `ActivityDetail`.
 *
 * Concentra el estado de edición (`editing` + refs para autofocus), la
 * capacidad `canEditActivity` y el PATCH vía `activitiesApi.update`. Al
 * cambiar de actividad el editor se pliega (mismo reset que el effect
 * monolítico que tenía el componente).
 */
import { useEffect, useId, useRef, useState } from "react";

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
  const [editing, setEditing] = useState(false);
  const editFormRef = useRef<HTMLElement>(null);
  const editFormId = useId();

  const activityId = activity?.id;

  // La ficha reutiliza el componente al cambiar de actividad: el editor
  // vuelve a empezar apagado.
  useEffect(() => {
    setEditing(false);
  }, [activityId]);

  // Al entrar en edición, el foco va al primer campo. `data-autofocus` solo lo
  // consume el efecto de apertura del Modal (open/focusKey), no al montar el
  // form dentro de un diálogo ya abierto.
  useEffect(() => {
    if (!editing) return;
    editFormRef.current
      ?.querySelector<HTMLElement>("[data-autofocus]")
      ?.focus();
  }, [editing]);

  const editable = activity ? canEditActivity(activity) : false;

  const handleUpdateActivity = async (updated: Activity) => {
    if (!user) throw new Error("Sesión requerida para editar la actividad.");
    if (!editable || !activity) return;

    await activitiesApi.update(user, String(activity.id), updated);
    await refresh();
    notifyActivitiesChanged();
    setEditing(false);
  };

  return {
    editing,
    setEditing,
    editFormRef,
    editFormId,
    editable,
    handleUpdateActivity,
  };
}
