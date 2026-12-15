"use client";

/**
 * Side sheet para invitar laborantes directamente a una actividad ya creada,
 * sin abrir una convocatoria.
 *
 * Se apila sobre el detalle de la actividad (`SheetStackProvider`): la hoja
 * inferior se desplaza a la derecha y esta muestra «Volver» en la cabecera,
 * igual que `LaboranteSheet`. Reutiliza el selector del paso «Invitar
 * laborantes» del formulario de alta y, al confirmar, llama a
 * `POST /application-call/invitations/` con los `staff_ids` elegidos.
 *
 * Los asistentes ya asignados (`excludeEmails`, que el detalle toma de
 * `activity.attendees` unido a las invitaciones aceptadas) no se ofrecen;
 * así el backend no rechaza el envío porque alguien ya participa. Los
 * invitados pendientes (`disabledEmails`) se excluyen del dropdown y se
 * listan en la sección «Invitados» con tag «Pendiente» (solo lectura, sin
 * opción de quitar): no se pueden volver a invitar. Los rechazados sí se
 * ofrecen (el backend reenvía la invitación).
 */
import { useEffect, useMemo, useState } from "react";
import { MailPlus } from "lucide-react";

import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import InviteLaborantes from "@/modules/activities/components/ActivityFormModal/InviteLaborantes/InviteLaborantes";
import { invitationsApi, type InvitedTarget } from "@/modules/invitations/api";
import shared from "@/styles/shared.module.css";
import styles from "./InviteLaborantesSheet.module.css";

export interface InviteLaborantesSheetProps {
  /** Id de la actividad; `null` cierra el panel. */
  activityId: string | null;
  /** Título de la actividad (subtítulo del panel). */
  activityTitle?: string;
  /** Inicio/fin de la actividad para el chequeo de disponibilidad. */
  startDateTime?: string;
  endDateTime?: string;
  /** Correos ya asignados a la actividad; no se ofrecen en el selector. */
  excludeEmails?: string[];
  /** Correos con invitación pendiente; se listan en «Invitados» (solo lectura). */
  disabledEmails?: string[];
  /** Se invoca tras crear las invitaciones (antes de cerrar el panel). */
  onInvited?: () => void;
  onClose: () => void;
}

export default function InviteLaborantesSheet({
  activityId,
  activityTitle,
  startDateTime,
  endDateTime,
  excludeEmails,
  disabledEmails,
  onInvited,
  onClose,
}: InviteLaborantesSheetProps) {
  const { user } = useAuth();
  // Apilada sobre el detalle: el cierre de la cabecera es «Volver».
  const { depth } = useSheetStack();

  const [invited, setInvited] = useState<InvitedTarget[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada apertura (id distinto) empieza con la selección vacía.
  useEffect(() => {
    setInvited([]);
    setError(null);
  }, [activityId]);

  const excluded = useMemo(() => excludeEmails ?? [], [excludeEmails]);

  const staffIds = useMemo(
    () =>
      invited
        .map((target) => target.staffId)
        .filter((id): id is number => typeof id === "number"),
    [invited],
  );

  const canSubmit = Boolean(user && activityId && staffIds.length > 0);

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return;
    if (!user || !activityId) return;

    setSubmitting(true);
    setError(null);
    try {
      await invitationsApi.create(user, { activityId, staffIds });
      onInvited?.();
      onClose();
    } catch (err: unknown) {
      console.error("Error al enviar invitaciones:", err);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron enviar las invitaciones.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SideSheet
      open={activityId !== null}
      onClose={onClose}
      focusKey={activityId ?? undefined}
      onBack={depth > 0 ? onClose : undefined}
      footer={
        activityId !== null ? (
          <div className={styles.footer}>
            {error && (
              <p className={styles.footer__error} role="alert">
                {error}
              </p>
            )}
            <div className={styles.footer__actions}>
              <button
                type="button"
                className={shared["btn-primary"]}
                onClick={() => void handleSubmit()}
                disabled={!canSubmit || submitting}
              >
                <MailPlus size={16} aria-hidden="true" />
                {submitting ? "Enviando…" : "Enviar invitaciones"}
              </button>
              <button
                type="button"
                className={shared["btn-secondary"]}
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </button>
            </div>
            <span className={styles.footer__note}>
              Recibirán la invitación aunque la actividad no tenga convocatoria.
            </span>
          </div>
        ) : undefined
      }
    >
      {activityId !== null && (
        <div className={styles.body}>
          {activityTitle && (
            <p className={styles.subtitle}>{activityTitle}</p>
          )}

          <InviteLaborantes
            startDateTime={startDateTime}
            endDateTime={endDateTime}
            invited={invited}
            onInvitedChange={setInvited}
            excludeEmails={excluded}
            disabledEmails={disabledEmails}
          />
        </div>
      )}
    </SideSheet>
  );
}
