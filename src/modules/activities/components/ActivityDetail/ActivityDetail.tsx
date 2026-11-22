"use client";

/**
 * Ficha de detalle de una actividad.
 *
 * Se monta dentro del side sheet de detalle (`ActivityDetailSheet`), que
 * reemplazó a la antigua página `/actividades/detalle?id=…`.
 *
 * Es **presentacional**: los datos llegan en `result` (el sheet los carga con
 * `useActivity`, una sola consulta que también alimenta el footer). Distingue
 * los tres estados: cargando (skeleton), 404 (`NotFound`) y fallo
 * (`ErrorState` con reintento).
 *
 * Con `embedded` va "al ras" dentro del panel: sin card, borde ni padding
 * propios (los aporta el shell del sheet).
 */
import { useEffect, useMemo, useState } from "react";
import {
  CalendarIcon,
  TagIcon,
  InfoIcon,
  ClipboardCheck,
  Pencil,
  Trash2,
  Wallet,
} from "lucide-react";

import Skeleton from "@/components/ui/Skeleton/Skeleton";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import NotFound from "@/components/ui/NotFound/NotFound";
import type { UseActivityResult } from "@/modules/activities/hooks/useActivity";
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
  type Activity,
} from "@/modules/activities/types/activity";
import { formatActivityDate } from "@/modules/activities/lib/date";
import {
  canDeleteActivity,
  canEditActivity,
} from "@/modules/activities/lib/capabilities";
import { notifyActivitiesChanged } from "@/modules/activities/lib/events";
import { formatPayment } from "@/modules/activities/lib/payment";
import { activitiesApi } from "@/modules/activities/api";
import ActivityFormModal from "@/modules/activities/components/ActivityFormModal/ActivityFormModal";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { useAttendanceModal } from "@/modules/attendance/providers/attendance-provider";
import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import CallDetailActions from "@/modules/application-calls/components/CallDetailActions/CallDetailActions";
import ConvocatoriaFormModal from "@/modules/application-calls/components/ConvocatoriaFormModal/ConvocatoriaFormModal";
import { applicationCallsApi } from "@/modules/application-calls/api";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";

import styles from "./ActivityDetail.module.css";
import shared from "@/styles/shared.module.css";

interface ActivityDetailProps {
  /** Datos ya cargados por el sheet (hook `useActivity`). */
  result: UseActivityResult;
  /** Renderiza sin card/padding propios (dentro de un panel/sheet). */
  embedded?: boolean;
}

export default function ActivityDetail({
  result,
  embedded = false,
}: ActivityDetailProps) {
  const { activity, loading, error, notFound, refresh } = result;
  const { session, user } = useAuth();
  const { closeActivityDetail } = useActivityDetail();
  const { openAttendance } = useAttendanceModal();
  const isCoordinator = session?.role === "coordinador";
  const { byActivity, refresh: refreshCalls, error: callsError } = useApplicationCalls(
    isCoordinator ? "coordinador" : null,
  );
  const [callFormOpen, setCallFormOpen] = useState(false);
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileResponse[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const call = useMemo(
    () => (activity ? byActivity.get(String(activity.id)) : undefined),
    [activity, byActivity],
  );

  const handleCreateCall = async (degreeIds: number[] | null) => {
    if (!activity || !user) {
      throw new Error("Sesión requerida para abrir una convocatoria.");
    }

    await applicationCallsApi.create(user, {
      activityId: String(activity.id),
      degreeIds: degreeIds ?? [],
    });
    await refreshCalls();
  };

  /**
   * Cierra el side sheet antes de abrir el modal de asistencia: ambos son
   * `<dialog>` y no conviene dejar dos abiertos a la vez.
   */
  const handleOpenAttendance = () => {
    if (!activity || activity.id == null) return;

    closeActivityDetail();
    openAttendance(String(activity.id), {
      title: activity.title,
      start: activity.start,
      end: activity.end,
      location: activity.location,
      status: activity.status,
      hourlyPayment: activity.hourlyPayment,
    });
  };

  useEffect(() => {
    if (!isCoordinator || !user) {
      setStaffProfiles([]);
      return;
    }

    let cancelled = false;
    void studentStaffApi
      .getAllStaff(user, ["aprobado"])
      .then((profiles) => {
        if (!cancelled) setStaffProfiles(profiles);
      })
      .catch(() => {
        if (!cancelled) setStaffProfiles([]);
      });

    return () => {
      cancelled = true;
    };
  }, [isCoordinator, user]);

  if (loading) {
    return (
      <div
        className={`${styles.detail}${embedded ? ` ${styles["detail--embedded"]}` : ""}`}
        role="status"
        aria-label="Cargando actividad"
      >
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

  const editable = canEditActivity(activity);
  const deletable = canDeleteActivity(activity);

  const handleUpdateActivity = async (updated: Activity) => {
    if (!user) throw new Error("Sesión requerida para editar la actividad.");
    if (!editable) return;

    await activitiesApi.update(user, String(activity.id), updated);
    await refresh();
    notifyActivitiesChanged();
    setEditOpen(false);
  };

  const handleDeleteActivity = async () => {
    if (!user || activity.id == null || deleting || !deletable) return;

    const warning =
      "¿Eliminar la actividad? Se cancelará, se quitará del calendario y no podrá deshacerse desde la aplicación.";

    if (!window.confirm(warning)) return;

    setActionError(null);
    setDeleting(true);
    try {
      await activitiesApi.remove(user, String(activity.id));
      notifyActivitiesChanged();
      closeActivityDetail();
    } catch (err: unknown) {
      console.error("Error al eliminar la actividad:", err);
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar la actividad.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div
        className={`${shared.card} ${styles.detail}${
          embedded ? ` ${styles["detail--embedded"]}` : ""
        }`}
      >
        <header className={styles.header}>
          <h1 className={styles.title}>{activity.title}</h1>
          {activity.status && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <InfoIcon size={18} />
                Estado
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
                <TagIcon size={18} />
                Tipo
              </span>
              <span className={`${styles.tag} ${styles["tag--type"]}`}>
                {ACTIVITY_TYPE_LABELS[activity.activityType]}
              </span>
            </div>
          )}
          {typeof activity.hourlyPayment === "number" && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <Wallet size={18} />
                Pago por hora
              </span>
              <span className={styles.tag}>{formatPayment(activity.hourlyPayment)}</span>
            </div>
          )}
          {activity.start && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <CalendarIcon size={18} />
                Horario Inicio
              </span>
              <span className={styles["tag"]}>
                {formatActivityDate(activity.start)}
              </span>
            </div>
          )}
          {activity.end && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <CalendarIcon size={18} />
                Horario Término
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

        <section className={styles.section}>
          <h2 className={styles["section__title"]}>
            Asistentes
          </h2>
          {activity.attendees && activity.attendees.length > 0 ? (
            <ul className={styles.attendees}>
              {activity.attendees.map((email) => {
                const profile = staffProfiles.find(
                  (staff) =>
                    staff.user_email.toLowerCase() === email.toLowerCase(),
                );

                return (
                  <li key={email} className={styles.attendee}>
                    <LaboranteIdentity
                      email={email}
                      name={profile?.user_name}
                      lastname={profile?.user_lastname}
                      rut={profile?.rut}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={`${styles.description} ${styles["description--empty"]}`}>
              Sin asistentes registrados
            </p>
          )}
        </section>

        {isCoordinator && (
          <section className={styles.section}>
            <h2 className={styles.section__title}>Acciones de coordinación</h2>
            {callsError && (
              <p className={styles.description}>{callsError}</p>
            )}
            {actionError && (
              <p className={styles["action-error"]} role="alert">
                {actionError}
              </p>
            )}
            <div className={styles["coordination-actions"]}>
              <CallDetailActions
                call={call}
                onOpen={() => setCallFormOpen(true)}
              />
              {editable && (
                <button
                  type="button"
                  className={`${shared["btn-secondary"]}`}
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil size={16} aria-hidden="true" />
                  Editar actividad
                </button>
              )}
              {deletable && (
                <button
                  type="button"
                  className={`${shared["btn-danger"]}`}
                  onClick={() => void handleDeleteActivity()}
                  disabled={deleting}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  {deleting ? "Eliminando…" : "Eliminar actividad"}
                </button>
              )}
              <button
                type="button"
                className={`${shared["btn-primary"]}`}
                onClick={handleOpenAttendance}
              >
                <ClipboardCheck size={16} aria-hidden="true" />
                Registrar asistencia
              </button>
            </div>
          </section>
        )}
      </div>

      {isCoordinator && (
        <>
          <ActivityFormModal
            open={editOpen}
            activity={activity}
            onClose={() => setEditOpen(false)}
            onSubmit={handleUpdateActivity}
            showCallSection={false}
          />
          <ConvocatoriaFormModal
            open={callFormOpen}
            activity={{ id: String(activity.id), title: activity.title }}
            onClose={() => setCallFormOpen(false)}
            onSubmit={handleCreateCall}
          />
        </>
      )}
    </>
  );
}
