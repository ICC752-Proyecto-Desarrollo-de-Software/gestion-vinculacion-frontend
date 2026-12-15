"use client";

/**
 * Abre el panel de invitación directa en una hoja apilada sobre el detalle de
 * la actividad (`SheetStackProvider`), con «Volver» en la cabecera.
 *
 * Mismo patrón que `useStaffProfileSheet` (student-staff): el `push` vive en el
 * provider de UI y este hook solo arma el nodo; `activities` es dueño tanto del
 * hook como de la sheet, así que no hay dependencia cruzada con `invitations`.
 *
 * No hace fetch: la sheet resuelve sus datos (`useActivityInvitations`) y el
 * envío (`invitationsApi.create`).
 */
import { useCallback } from "react";

import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import InviteLaborantesSheet from "@/modules/activities/components/ActivityDetail/InviteLaborantesSheet/InviteLaborantesSheet";

export interface OpenInviteLaborantesParams {
  activityId: string;
  activityTitle?: string;
  startDateTime?: string;
  endDateTime?: string;
  /** Correos ya asignados a la actividad; no se ofrecen en el selector. */
  excludeEmails?: string[];
  /** Correos con invitación pendiente; se listan en «Invitados» (solo lectura). */
  disabledEmails?: string[];
  /** Se invoca tras crear las invitaciones (antes de cerrar la sheet). */
  onInvited?: () => void;
}

export function useInviteLaborantesSheet() {
  const { push, pop } = useSheetStack();

  const openInviteLaborantes = useCallback(
    (params: OpenInviteLaborantesParams) => {
      const key = `invite-laborantes:${params.activityId}`;
      push({
        key,
        node: (
          <InviteLaborantesSheet
            activityId={params.activityId}
            activityTitle={params.activityTitle}
            startDateTime={params.startDateTime}
            endDateTime={params.endDateTime}
            excludeEmails={params.excludeEmails}
            disabledEmails={params.disabledEmails}
            onInvited={params.onInvited}
            onClose={() => pop(key)}
          />
        ),
      });
    },
    [push, pop],
  );

  return { openInviteLaborantes };
}
