"use client";

/**
 * Abre la gestión de postulaciones de una convocatoria en una hoja apilada
 * sobre el detalle de la actividad (`SheetStackProvider`), con «Volver» en
 * la cabecera.
 *
 * Mismo patrón que `useInviteLaborantesSheet`: el `push` vive en el provider
 * de UI y este hook solo arma el nodo. `application-calls` es dueño tanto
 * del hook como de la sheet, así que no hay dependencia cruzada.
 *
 * No hace fetch propio de la convocatoria: la sheet recibe el objeto
 * `ApplicationCall` que el detalle ya cargó (`useApplicationCalls`) y sus
 * postulaciones las resuelve `useCallApplicants`.
 */
import { useCallback } from "react";

import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import CallApplicantsSheet from "@/modules/application-calls/components/CallApplicantsSheet/CallApplicantsSheet";
import type { ApplicationCall } from "../api/application-calls.types";

export interface OpenCallApplicantsParams {
  /** Convocatoria a gestionar (objeto vivo del listado del padre). */
  call: ApplicationCall;
  activityTitle?: string;
  activityDate?: string;
  /** Tras una mutación individual (T2/T3): refresca el listado del padre. */
  onChanged?: () => void;
  /** Tras confirmar la selección (antes de cerrar la hoja). */
  onConfirmedSelection?: () => void;
}

export function useCallApplicantsSheet() {
  const { push, pop } = useSheetStack();

  const openCallApplicants = useCallback(
    (params: OpenCallApplicantsParams) => {
      const key = `call-applicants:${params.call.idCall}`;
      push({
        key,
        node: (
          <CallApplicantsSheet
            call={params.call}
            activityTitle={params.activityTitle}
            activityDate={params.activityDate}
            onChanged={params.onChanged}
            onConfirmedSelection={params.onConfirmedSelection}
            onClose={() => pop(key)}
          />
        ),
      });
    },
    [push, pop],
  );

  return { openCallApplicants };
}
