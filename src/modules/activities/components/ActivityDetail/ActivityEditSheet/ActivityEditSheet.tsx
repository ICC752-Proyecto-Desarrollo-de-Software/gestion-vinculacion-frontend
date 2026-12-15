"use client";

/**
 * Side sheet con el formulario de edición de una actividad.
 *
 * Se apila sobre el detalle (`SheetStackProvider`): «Volver» en la cabecera
 * y sin título (patrón de las segundas hojas; el `ActivityForm` ya trae su
 * propio contenido). Reutiliza el paso 0 del `ActivityFormModal` (modo
 * edición, sin invitaciones ni convocatoria) con su «Cancelar» propio.
 *
 * El guardado (PATCH + refresh) vive en `useActivityEdit` del orquestador:
 * aquí solo se compone el form y se cierra la hoja tras un envío exitoso
 * (si `onSubmit` lanza, el error lo pinta el formulario y la hoja queda
 * abierta).
 */
import { useId } from "react";

import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import { ActivityForm } from "@/modules/activities/components/ActivityFormModal/ActivityForm/ActivityForm";
import type { Activity } from "@/modules/activities/types/activity";
import styles from "./ActivityEditSheet.module.css";

export interface ActivityEditSheetProps {
  /** Actividad editada; `null` cierra la hoja. */
  activity: Activity | null;
  /** Guarda los cambios; propaga el error al formulario. */
  onSubmit: (updated: Activity) => void | Promise<void>;
  onClose: () => void;
}

export default function ActivityEditSheet({
  activity,
  onSubmit,
  onClose,
}: ActivityEditSheetProps) {
  // Apilada sobre el detalle: el cierre de la cabecera es «Volver».
  const { depth } = useSheetStack();
  const formId = useId();

  return (
    <SideSheet
      open={activity !== null}
      onClose={onClose}
      focusKey={activity ? String(activity.id) : undefined}
      onBack={depth > 0 ? onClose : undefined}
      closeLabel="Cerrar edición"
    >
      {activity && (
        <div className={styles.body}>
          <ActivityForm
            id={formId}
            activity={activity}
            onSubmit={async (updated) => {
              await onSubmit(updated);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      )}
    </SideSheet>
  );
}
