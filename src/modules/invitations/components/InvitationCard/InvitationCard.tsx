import {
  CalendarIcon,
  Check,
  MailCheck,
  MailClock,
  MailX,
  MapPin,
  X,
} from "lucide-react";
import { ACTIVITY_TYPE_LABELS } from "@/modules/activities/types/activity";
import styles from "./InvitationCard.module.css";
import shared from "@/styles/shared.module.css";
import type { Invitation, InvitationAnswer } from "../../api";
import { formatFecha } from "../../lib/format";

interface InvitationCardProps {
  invitation: Invitation;
  /** Respuesta en vuelo para esta invitación. */
  busy: boolean;
  /** Error de la última respuesta; se pinta bajo las acciones. */
  errorMessage?: string;
  onRespond: (status: InvitationAnswer) => void;
  /** Abre el sheet de detalle (`InvitationDetailSheet`) con esta invitación. */
  onDetailsClick: (invitationId: number) => void;
}

const STATUS_CONFIG = {
  pendiente: {
    label: "Pendiente",
    iconClassName: "icon__wrapper--pending",
    icon: MailClock,
  },
  aceptada: {
    label: "Aceptada",
    iconClassName: "icon__wrapper--accepted",
    icon: MailCheck,
  },
  rechazada: {
    label: "Rechazada",
    iconClassName: "icon__wrapper--rejected",
    icon: MailX,
  },
} as const;

export default function InvitationCard({
  invitation,
  busy,
  errorMessage,
  onRespond,
  onDetailsClick,
}: InvitationCardProps) {
  const status = STATUS_CONFIG[invitation.status];
  const pendiente = invitation.status === "pendiente";

  return (
    <article className={styles.activity}>
      <div className={styles.content}>
        <div
          className={`${styles["icon__wrapper"]} ${styles[status.iconClassName]}`}
        >
          <status.icon size={24} strokeWidth={1.8} />
          <span className={styles["icon__label"]}>{status.label}</span>
        </div>

        <div className={styles.details}>
          <div className={styles.header}>
            <h4 className={styles.title}>{invitation.activityTitle}</h4>
          </div>

          <div className={styles.tags}>
            <div className={`${styles.tag} ${styles.type}`}>
              {ACTIVITY_TYPE_LABELS[invitation.activity.type]}
            </div>
            <div className={styles.tag}>
              <CalendarIcon size={13} />
              <span>{formatFecha(invitation.activity.start)}</span>
            </div>
            {invitation.activityLocation && (
              <div className={`${styles.tag} ${styles.location}`}>
                <MapPin size={13} />
                <span>{invitation.activityLocation}</span>
              </div>
            )}
          </div>

          <div className={styles.dates}>
            <p className={styles.date}>
              Enviada el {formatFecha(invitation.sentAt)}
            </p>
            {invitation.respondedAt && (
              <>
                <p className={styles.date}>-</p>
                <p className={styles.date}>
                  Respondida el {formatFecha(invitation.respondedAt)}
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            className={styles.details__link}
            onClick={() => onDetailsClick(invitation.id)}
          >
            Ver detalles
          </button>

          {errorMessage && (
            <p className={styles.error} role="alert">
              {errorMessage}
            </p>
          )}
        </div>
      </div>

      {/* Acciones: solo mientras la invitación está pendiente. */}
      {pendiente && (
        <div className={styles.actions}>
          <button
            type="button"
            className={shared["btn-primary"]}
            disabled={busy}
            onClick={() => onRespond("aceptada")}
          >
            <Check size={18} aria-hidden="true" />
            {busy ? "Enviando…" : "Aceptar"}
          </button>
          <button
            type="button"
            className={shared["btn-danger"]}
            disabled={busy}
            onClick={() => onRespond("rechazada")}
          >
            <X size={18} aria-hidden="true" />
            Rechazar
          </button>
        </div>
      )}
    </article>
  );
}
