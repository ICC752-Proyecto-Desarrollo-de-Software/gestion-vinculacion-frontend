import {
  CalendarIcon,
  MapPin,
  Megaphone,
  Plus,
  X,
} from "lucide-react";
import { formatActivityDate } from "@/modules/activities/lib/date";
import { ACTIVITY_TYPE_LABELS } from "@/modules/activities/types/activity";
import styles from "./CallCard.module.css";
import shared from "@/styles/shared.module.css";
import type { ApplicationCall, MyApplicationStatus } from "../../api";

interface CallCardProps {
  /** Convocatoria abierta (con `activitySummary` completado por el listado). */
  call: ApplicationCall;
  /** Solicitud en vuelo para esta convocatoria. */
  busy: boolean;
  /** Error de la última solicitud; se pinta bajo las acciones. */
  errorMessage?: string;
  onApply: () => void;
  onCancel: () => void;
  /** Abre el sheet de detalle (`CallDetailSheet`) con esta convocatoria. */
  onDetailsClick: (idCall: number) => void;
}

/**
 * Icono del estado de mi postulación (colores como `InvitationCard`).
 * No existe el estado «Postulado»: una vez enviada, la postulación queda
 * «En espera» de la revisión del coordinador.
 */
const ICON_BY_STATUS: Record<
  Exclude<MyApplicationStatus, null>,
  { label: string; className: string }
> = {
  en_espera: { label: "En espera", className: "icon__wrapper--wait" },
  aceptada: { label: "En espera", className: "icon__wrapper--wait" },
  seleccionada: { label: "Seleccionada", className: "icon__wrapper--info" },
  rechazada: { label: "Rechazado", className: "icon__wrapper--rejected" },
};

/** Sin postulación (`null`): convocatoria disponible. */
const ICON_NO_APPLICATION = {
  label: "Abierta",
  className: "icon__wrapper--info",
} as const;

export default function CallCard({
  call,
  busy,
  errorMessage,
  onApply,
  onCancel,
  onDetailsClick,
}: CallCardProps) {
  const summary = call.activitySummary;
  if (!summary) return null;

  const status = call.myApplicationStatus ?? null;
  const enEspera = status === "en_espera";
  const aceptada = status === "aceptada" || status === "seleccionada";
  // Postulación viva = el coordinador aún puede seleccionarme (o lo hizo).
  const postulacionViva = enEspera || aceptada;
  // Sin postulación o rechazada: puedo volver a postular mientras siga abierta.
  const puedePostular = !postulacionViva;
  const icon = status === null ? ICON_NO_APPLICATION : ICON_BY_STATUS[status];

  return (
    <article className={styles.activity}>
      <div className={styles.content}>
        <div className={`${styles["icon__wrapper"]} ${styles[icon.className]}`}>
          <Megaphone size={24} strokeWidth={1.8} />
          <span className={styles["icon__label"]}>{icon.label}</span>
        </div>

        <div className={styles.details}>
          <div className={styles.header}>
            <h4 className={styles.title}>{summary.title}</h4>
          </div>

          <div className={styles.tags}>
            {summary.activityType && (
              <div className={`${styles.tag} ${styles.type}`}>
                {ACTIVITY_TYPE_LABELS[summary.activityType]}
              </div>
            )}
            <span className={styles.tag}>
              <CalendarIcon size={13} />
              <span>{formatActivityDate(summary.start)}</span>
            </span>
            {summary.location && (
              <span className={`${styles.tag} ${styles.location}`}>
                <MapPin size={13} />
                <span>{summary.location}</span>
              </span>
            )}
          </div>

          <div className={styles.dates}>
            <p className={styles.date}>
              Abierta el {formatActivityDate(call.callCreatedAt)}
            </p>
          </div>

          <button
            type="button"
            className={styles.details__link}
            onClick={() => onDetailsClick(call.idCall)}
          >
            Ver detalles
          </button>

          {errorMessage && (
            <p className={styles.footer__error} role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <div className={styles.actions}>
          {puedePostular && (
            <button
              type="button"
              className={shared["btn-primary"]}
              disabled={busy}
              onClick={onApply}
            >
              <Plus size={16} aria-hidden="true" />
              {busy ? "Enviando…" : "Postular"}
            </button>
          )}

          {postulacionViva && (
            <button
              type="button"
              className={shared["btn-danger"]}
              disabled={busy}
              onClick={onCancel}
            >
              <X size={16} aria-hidden="true" />
              Cancelar
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
