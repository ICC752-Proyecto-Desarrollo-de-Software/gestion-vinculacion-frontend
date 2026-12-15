"use client";

/**
 * Abre la edición de una actividad en una hoja apilada sobre el detalle
 * (`SheetStackProvider`), con «Volver» en la cabecera y sin título.
 *
 * Mismo patrón que `useInviteLaborantesSheet`: el `push` vive en el provider
 * de UI y este hook solo arma el nodo; `activities` es dueño tanto del hook
 * como de la sheet. El guardado se pasa como `onSubmit` (el `handleUpdateActivity`
 * del orquestador), que refresca el detalle antes de que la hoja se cierre.
 */
import { useCallback } from "react";

import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import ActivityEditSheet from "@/modules/activities/components/ActivityDetail/ActivityEditSheet/ActivityEditSheet";
import type { Activity } from "@/modules/activities/types/activity";

export interface OpenActivityEditParams {
  activityId: string;
  /** Actividad a editar (capturada al abrir). */
  activity: Activity;
  /** Guarda los cambios (PATCH + refresh); propaga el error al formulario. */
  onSubmit: (updated: Activity) => void | Promise<void>;
}

export function useActivityEditSheet() {
  const { push, pop } = useSheetStack();

  const openActivityEdit = useCallback(
    (params: OpenActivityEditParams) => {
      const key = "activity-edit";
      push({
        key,
        node: (
          <ActivityEditSheet
            activity={params.activity}
            onSubmit={params.onSubmit}
            onClose={() => pop(key)}
          />
        ),
      });
    },
    [push, pop],
  );

  return { openActivityEdit };
}
