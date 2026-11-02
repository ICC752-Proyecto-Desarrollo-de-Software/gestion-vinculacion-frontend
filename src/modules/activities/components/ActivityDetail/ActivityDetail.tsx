"use client";

/**
 * Ficha de detalle de una actividad (`/actividades/detalle?id=…`).
 *
 * Carga la actividad por id con `useActivity` y distingue los tres estados:
 * cargando (skeleton), 404 (`NotFound`) y fallo (`ErrorState` con reintento).
 *
 * TODO(coordinador): las acciones sobre la actividad (estado/apertura de
 * convocatoria y cancelación lógica) quedan pendientes; por ahora solo se
 * muestra un aviso en la sección de coordinación.
 */
import {
  CalendarIcon,
  ExternalLink,
  TagIcon,
  Users,
  InfoIcon
} from "lucide-react";

import Skeleton from "@/components/ui/Skeleton/Skeleton";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import NotFound from "@/components/ui/NotFound/NotFound";
import { useActivity } from "@/modules/activities/hooks/useActivity";
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
} from "@/modules/activities/types/activity";
import { formatActivityDate } from "@/modules/activities/lib/date";
import { useAuth } from "@/modules/auth/providers/auth-provider";

import styles from "./ActivityDetail.module.css";
import shared from "@/styles/shared.module.css";

interface ActivityDetailProps {
  activityId: string;
}

/** `$20.000` (CLP, sin decimales) o `null` si no hay monto. */
function formatPayment(payment?: number): string | null {
  if (payment === undefined || payment === null) return null;
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(payment);
}

export default function ActivityDetail({ activityId }: ActivityDetailProps) {
  const { activity, loading, error, notFound, refresh } = useActivity(activityId);
  const { session } = useAuth();
  const isCoordinator = session?.role === "coordinador";

  if (loading) {
    return (
      <div className={styles.detail} role="status" aria-label="Cargando actividad">
        <Skeleton width="40%" height="1.75rem" />
        <Skeleton width="25%" height="1rem" />
        <Skeleton width="100%" height="9rem" radius="1rem" />
      </div>
    );
  }

  if (notFound) {
    return <NotFound code="404" />;
  }

  if (error || !activity) {
    return (
      <ErrorState
        title="No se pudo cargar la actividad"
        message={error ?? "Intenta de nuevo en unos segundos."}
        onRetry={() => void refresh()}
      />
    );
  }

  const payment = formatPayment(activity.payment);

  return (
    <div className={`${shared.card} ${styles.detail}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>{activity.title}</h1>
        {activity.status && (
          <div className={styles["detail__row"]}>
            <span className={styles["detail__label"]}>
              <InfoIcon size={16} />
              Estado:
            </span>
            <div className={styles.status}>
              <span className={styles["status-dot"]}></span>
              <span
                className={`${styles["status__value"]} ${styles[`status-value--${activity.status}`] ?? ""}`}
              >
                {ACTIVITY_STATUS_LABELS[activity.status]}
              </span>
            </div>
          </div>
        )}
        {activity.activityType && (
          <div className={styles["detail__row"]}>
            <span className={styles["detail__label"]}>
              <TagIcon size={16} />
              Tipo:
            </span>
            <span className={`${styles.tag} ${styles["tag--type"]}`}>
              {ACTIVITY_TYPE_LABELS[activity.activityType]}
            </span>
          </div>
        )}
        {activity.start && (
          <div className={styles["detail__row"]}>
            <span className={styles["detail__label"]}>
              <CalendarIcon size={16} />
              Horario Inicio:
            </span>
            <span className={styles["tag"]}>
              {formatActivityDate(activity.start)}
            </span>
          </div>
        )}
        {activity.end && (
          <div className={styles["detail__row"]}>
            <span className={styles["detail__label"]}>
              <CalendarIcon size={16} />
              Horario Término:
            </span>
            <span className={styles["tag"]}>
              {formatActivityDate(activity.end)}
            </span>
          </div>
        )}
      </header>

      <section className={styles.section}>
        <h2 className={styles["section__title"]}>Descripción</h2>
        {activity.description ? (
          <p className={styles.description}>
            {activity.description?.trim()}
          </p>
        ) : (
          <p className={`${styles.description} ${styles["description--empty"]}`}>
            Sin descripción
          </p>
        )}
      </section>

      <section className={`${styles.section}`}>
        <h2 className={styles["section__title"]}>
          Asistentes
        </h2>
        {activity.attendees && activity.attendees.length > 0 ? (
          <ul className={styles.attendees}>
            {activity.attendees.map((email) => (
              <li key={email} className={styles.attendee}>
                {email}
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${styles.description} ${styles["description--empty"]}`}>
            Sin asistentes registrados
          </p>
        )}
      </section>

      {activity.htmlLink && (
        <a
          href={activity.htmlLink}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles["calendar-link"]} ${shared["btn-secondary"]}`}
        >
          <ExternalLink size={16} aria-hidden="true" />
          Ver en Google Calendar
        </a>
      )}

      {isCoordinator && (
        <section className={styles.section}>
          <h2 className={styles.section__title}>Acciones de coordinación</h2>
          {/* TODO(coordinador): aquí irán el estado/apertura de la convocatoria
              (CallDetailActions + ConvocatoriaFormModal) y la cancelación
              lógica de la actividad (activitiesApi.remove). */}
          <p className={styles.description}>
            Próximamente...
          </p>
        </section>
      )}
    </div>
  );
}
