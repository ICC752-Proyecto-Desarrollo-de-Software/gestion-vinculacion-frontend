"use client";

/**
 * Side sheet con el detalle de una invitación directa (vista laborante).
 *
 * Es el equivalente a `ActivityDetailSheet`, con tres diferencias:
 *  - **Sin fetch**: los datos llegan del objeto `Invitation` que la lista ya
 *    trae, así que no hay skeleton, 404 ni estado de error de carga.
 *  - **Sin asistentes** y **sin acciones de coordinación** (el detalle de
 *    actividad sí los muestra; acá no corresponden al laborante).
 *  - **Sin link a Google Calendar**: el footer expone Aceptar/Rechazar
 *    mientras la invitación esté pendiente.
 *
 * El sheet se cierra solo cuando la respuesta tiene éxito; si el backend
 * falla, queda abierto y muestra el error en el footer. El estado lo maneja
 * el padre (`LaboranteInvitations`) con la misma acción optimista que la
 * tarjeta, así card y sheet nunca muestran cosas distintas.
 */
import { Check, MapPin, Tag, Wallet, CalendarIcon, X, Mail } from "lucide-react";
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import {
  ACTIVITY_TYPE_LABELS,
} from "@/modules/activities/types/activity";
import { formatActivityDate } from "@/modules/activities/lib/date";
import { formatPayment } from "@/modules/activities/lib/payment";
import type {
  Invitation,
  InvitationAnswer,
  InvitationStatus,
} from "../../api";
import { formatFecha } from "../../lib/format";
import styles from "./InvitationDetailSheet.module.css";
import shared from "@/styles/shared.module.css";

interface InvitationDetailSheetProps {
  /** Invitación abierta; `null` cierra el panel. */
  invitation: Invitation | null;
  onClose: () => void;
  /** Respuesta en vuelo (misma bandera que usa la tarjeta). */
  busy?: boolean;
  /** Error de la última respuesta; se pinta en el footer. */
  errorMessage?: string;
  onRespond: (status: InvitationAnswer) => void;
}

/** Etiqueta de cada estado de la invitación. */
const INVITATION_STATUS_LABEL: Record<InvitationStatus, string> = {
  pendiente: "Respuesta pendiente",
  aceptada: "Invitación aceptada",
  rechazada: "Invitación rechazada",
};

export default function InvitationDetailSheet({
  invitation,
  onClose,
  busy = false,
  errorMessage,
  onRespond,
}: InvitationDetailSheetProps) {
  const pendiente = invitation?.status === "pendiente";

  return (
    <SideSheet
      open={invitation !== null}
      onClose={onClose}
      focusKey={invitation ? String(invitation.id) : undefined}
      footer={
        invitation ? (
          <div className={styles.footer}>
            {errorMessage && (
              <p className={styles.footer__error} role="alert">
                {errorMessage}
              </p>
            )}

            {pendiente ? (
              <>
                <div className={styles.footer__actions}>
                  <button
                    type="button"
                    className={shared["btn-primary"]}
                    disabled={busy}
                    onClick={() => onRespond("aceptada")}
                  >
                    <Check size={16} aria-hidden="true" />
                    {busy ? "Enviando…" : "Aceptar"}
                  </button>
                  <button
                    type="button"
                    className={shared["btn-danger"]}
                    disabled={busy}
                    onClick={() => onRespond("rechazada")}
                  >
                    <X size={16} aria-hidden="true" />
                    Rechazar
                  </button>
                </div>
                <span className={styles.footer__note}>
                  Al aceptar quedarás asignado(a) a la actividad.
                </span>
              </>
            ) : null}
          </div>
        ) : undefined
      }
    >
      {invitation && (
        <div className={styles.detail}>
          <header className={styles.header}>
            <h1 className={styles.title}>
              {invitation.activityTitle ?? "Actividad"}
            </h1>

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <Mail size={18} aria-hidden="true" />
                Invitación
              </span>
              <span
                className={`${styles.status} ${styles[`status--${invitation.status}`] ?? ""}`}
              >
                <span className={styles["status-dot"]} />
                {INVITATION_STATUS_LABEL[invitation.status]}
              </span>
            </div>

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <Tag size={18} aria-hidden="true" />
                Tipo
              </span>
              <span className={`${styles.tag} ${styles["tag--type"]}`}>
                {ACTIVITY_TYPE_LABELS[invitation.activity.type]}
              </span>
            </div>

            {typeof invitation.activity.hourlyPayment === "number" && (
              <div className={styles["detail__row"]}>
                <span className={styles["detail__label"]}>
                  <Wallet size={18} aria-hidden="true" />
                  Pago por hora
                </span>
                <span className={styles.tag}>
                  {formatPayment(invitation.activity.hourlyPayment)}
                </span>
              </div>
            )}

            {invitation.activityLocation && (
              <div className={styles["detail__row"]}>
                <span className={styles["detail__label"]}>
                  <MapPin size={18} aria-hidden="true" />
                  Ubicación
                </span>
                <span className={styles.tag}>
                  {invitation.activityLocation}
                </span>
              </div>
            )}

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <CalendarIcon size={18} aria-hidden="true" />
                Horario inicio
              </span>
              <span className={styles.tag}>
                {formatActivityDate(invitation.activity.start)}
              </span>
            </div>

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <CalendarIcon size={18} aria-hidden="true" />
                Horario término
              </span>
              <span className={styles.tag}>
                {formatActivityDate(invitation.activity.end)}
              </span>
            </div>
          </header>

          <section className={styles.section}>
            <h2 className={styles["section__title"]}>Invitación directa</h2>
            <p className={styles.meta}>
              Enviada el {formatFecha(invitation.sentAt)}
            </p>
            <p className={styles.meta}>
              {invitation.respondedAt && `Respondida el ${formatFecha(invitation.respondedAt)}`}
            </p>
          </section>
        </div>
      )}
    </SideSheet>
  );
}
