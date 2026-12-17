"use client";

/**
 * Contenido del side sheet de detalle de una actividad.
 *
 * Compone el shell `SideSheet` con la ficha `ActivityDetail` (misma carga y
 * estados de la antigua página `/actividades/detalle?id=…`): el provider del
 * dashboard monta este componente y lo abre/cierra según el id en contexto.
 *
 * El hook `useActivity` vive **aquí** (una sola consulta por apertura) porque
 * el resultado alimenta la ficha. El link a Google Calendar (`htmlLink`) se
 * pinta dentro de la pestaña «Descripción» de `ActivityDetail`, así que el
 * sheet no tiene footer (y en edición, donde las pestañas se ocultan, tampoco).
 */
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import ActivityDetail from "@/modules/activities/components/ActivityDetail/ActivityDetail";
import { useActivity } from "@/modules/activities/hooks/useActivity";

/** Key de esta hoja dentro del `SheetStackProvider`. */
const SHEET_KEY = "activity-detail";

interface ActivityDetailSheetProps {
  /** Id de la actividad abierta; `null` cierra el panel. */
  activityId: string | null;
  onClose: () => void;
}

export default function ActivityDetailSheet({
  activityId,
  onClose,
}: ActivityDetailSheetProps) {
  const { activity, loading, error, notFound, refresh } = useActivity(activityId);
  // Con otra hoja encima (perfil de un laborante) el panel se desplaza a la
  // derecha, casi fuera de vista (canto de 8px visible en el borde derecho),
  // y vuelve al cerrarla: el contenido no se
  // desmonta, así que pestañas, scroll y asistencia pendiente se conservan.
  const { isShifted } = useSheetStack();

  // El hook no limpia la actividad anterior al cambiar de id: sin este guard,
  // el frame previo al effect pintaría la ficha de la actividad anterior.
  const stale =
    activityId !== null &&
    activity !== null &&
    activity.id !== undefined &&
    String(activity.id) !== activityId;
  const isLoading = loading || stale;

  return (
    <SideSheet
      open={activityId !== null}
      onClose={onClose}
      focusKey={activityId ?? undefined}
      shifted={isShifted(SHEET_KEY)}
    >
      {activityId !== null && (
        <ActivityDetail
          result={{
            activity: stale ? null : activity,
            loading: isLoading,
            error,
            notFound,
            refresh,
          }}
          embedded
        />
      )}
    </SideSheet>
  );
}
