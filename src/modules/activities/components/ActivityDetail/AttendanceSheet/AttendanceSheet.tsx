"use client";

/**
 * Side sheet con el formulario de registro de asistencia de una actividad.
 *
 * Se apila sobre el detalle (`SheetStackProvider`): «Volver» en la cabecera
 * y sin título (patrón de las segundas hojas); el subtítulo es el título de
 * la actividad. Compose el cuerpo y las acciones del `AttendanceForm`
 * (filas apiladas, `stacked`) con el footer fijo del `SideSheet`.
 *
 * El estado del formulario es el de `useAttendanceForm` (borrador, guardado,
 * confirmación). Cierres:
 *  - Escape/backdrop/×/«Volver» → confirma si `hasChanges` antes de cerrar;
 *  - «Cancelar» → `requestClose` (la confirmación propia del form);
 *  - tras guardar con éxito → se cierra sola (`onSaved`).
 */
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import { useAttendanceForm } from "@/modules/attendance/hooks/useAttendanceForm";
import type { AttendanceActivityMeta } from "@/modules/attendance/types/attendance";
import {
  AttendanceFormBody,
  AttendanceFormActions,
} from "@/modules/attendance/components/AttendanceForm/AttendanceForm";
import formStyles from "@/modules/attendance/components/AttendanceForm/AttendanceForm.module.css";
import styles from "./AttendanceSheet.module.css";

export interface AttendanceSheetProps {
  /** Actividad cuya asistencia se edita; `null` cierra la hoja. */
  activityId: string | null;
  /** Datos de encabezado que conoce el detalle (título, fechas, estado). */
  activityMeta: AttendanceActivityMeta | null;
  /** Tras guardar: refresca la asistencia del detalle (lista y totales). */
  onSaved?: () => void | Promise<void>;
  onClose: () => void;
}

export default function AttendanceSheet({
  activityId,
  activityMeta,
  onSaved,
  onClose,
}: AttendanceSheetProps) {
  // Apilada sobre el detalle: el cierre de la cabecera es «Volver».
  const { depth } = useSheetStack();

  const form = useAttendanceForm({
    activityId,
    activityMeta,
    onClose,
    onSaved: async () => {
      await onSaved?.();
      onClose();
    },
  });

  /** Cierre de la hoja (Escape/backdrop/×/Volver): respeta el borrador. */
  const requestSheetClose = () => {
    if (form.saving) return;
    if (
      form.hasChanges &&
      !window.confirm("Hay cambios sin guardar. ¿Descartar los cambios?")
    ) {
      return;
    }
    onClose();
  };

  return (
    <SideSheet
      open={activityId !== null}
      onClose={requestSheetClose}
      focusKey={activityId ?? undefined}
      onBack={depth > 0 ? requestSheetClose : undefined}
      closeLabel="Cerrar registro de asistencia"
      footer={
        activityId !== null ? <AttendanceFormActions form={form} /> : undefined
      }
    >
      {activityId !== null && (
        <div className={styles.body}>
          {activityMeta?.title && (
            <p className={styles.subtitle}>{activityMeta.title}</p>
          )}

          <div className={formStyles.form}>
            <AttendanceFormBody
              form={form}
              activityMeta={activityMeta}
              stacked
              onLinkClose={onClose}
            />
          </div>
        </div>
      )}
    </SideSheet>
  );
}
