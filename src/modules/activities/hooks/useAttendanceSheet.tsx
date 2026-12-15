"use client";

/**
 * Abre el registro de asistencia en una hoja apilada sobre el detalle de la
 * actividad (`SheetStackProvider`), con «Volver» en la cabecera y sin título.
 *
 * Mismo patrón que `useInviteLaborantesSheet`: el `push` vive en el provider
 * de UI y este hook solo arma el nodo; `activities` es dueño tanto del hook
 * como de la sheet (el contenido es de `attendance`, ya una dependencia
 * existente del detalle).
 *
 * El detalle solo pasa `onSaved` (refrescar lista/totales): el borrador, la
 * confirmación de cierre y el guardado viven en la hoja
 * (`useAttendanceForm`).
 */
import { useCallback } from "react";

import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import AttendanceSheet from "@/modules/activities/components/ActivityDetail/AttendanceSheet/AttendanceSheet";
import type { AttendanceActivityMeta } from "@/modules/attendance/types/attendance";

export interface OpenAttendanceParams {
  activityId: string;
  /** Encabezado de la actividad (título, fechas, estado). */
  activityMeta: AttendanceActivityMeta | null;
  /** Tras guardar: refresca la asistencia del detalle (lista y totales). */
  onSaved?: () => void | Promise<void>;
}

export function useAttendanceSheet() {
  const { push, pop } = useSheetStack();

  const openAttendance = useCallback(
    (params: OpenAttendanceParams) => {
      const key = "activity-attendance";
      push({
        key,
        node: (
          <AttendanceSheet
            activityId={params.activityId}
            activityMeta={params.activityMeta}
            onSaved={params.onSaved}
            onClose={() => pop(key)}
          />
        ),
      });
    },
    [push, pop],
  );

  return { openAttendance };
}
