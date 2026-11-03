"use client";

/**
 * Contenido del side sheet de detalle de una actividad.
 *
 * Compone el shell `SideSheet` con la ficha `ActivityDetail` (misma carga y
 * estados de la antigua página `/actividades/detalle?id=…`): el provider del
 * dashboard monta este componente y lo abre/cierra según el id en contexto.
 *
 * El hook `useActivity` vive **aquí** (una sola consulta por apertura) porque
 * el resultado alimenta a vez el body (ficha) y el footer (link de Google
 * Calendar, que queda fuera del área de scroll).
 */
import { ExternalLink } from "lucide-react";
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import ActivityDetail from "@/modules/activities/components/ActivityDetail/ActivityDetail";
import { useActivity } from "@/modules/activities/hooks/useActivity";
import styles from "./ActivityDetailSheet.module.css";
import shared from "@/styles/shared.module.css";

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

  // El hook no limpia la actividad anterior al cambiar de id: sin este guard,
  // el frame previo al effect pintaría la ficha de la actividad anterior.
  const stale =
    activityId !== null &&
    activity !== null &&
    activity.id !== undefined &&
    String(activity.id) !== activityId;
  const isLoading = loading || stale;

  const htmlLink =
    !isLoading && !error && !notFound ? activity?.htmlLink : undefined;

  return (
    <SideSheet
      open={activityId !== null}
      onClose={onClose}
      focusKey={activityId ?? undefined}
      footer={
        htmlLink ? (
          <a
            href={htmlLink}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles["footer__link"]} ${shared["btn-secondary"]}`}
          >
            <ExternalLink size={16} aria-hidden="true" />
            Ver en Google Calendar
          </a>
        ) : undefined
      }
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
