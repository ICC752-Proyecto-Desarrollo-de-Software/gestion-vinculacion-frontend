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
 * Los controles de **editar/eliminar** se portalan al slot de la cabecera del
 * sheet (`useModalHeaderSlot`, al lado del ×): el estado y los handlers siguen
 * aquí, solo cambian de sitio en el DOM. Al editar, el body reemplaza las
 * pestañas por el `ActivityForm` en línea (sin un segundo `<dialog>` encima) y
 * los iconos de la cabecera se ocultan.
 *
 * Con `embedded` va "al ras" dentro del panel: sin card, borde ni padding
 * propios (los aporta el shell del sheet).
 */
import { useEffect, useMemo, useRef, useState, useId } from "react";
import { createPortal } from "react-dom";
import {
  CalendarIcon,
  TagIcon,
  InfoIcon,
  ClipboardCheck,
  Pencil,
  Trash2,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  ExternalLink,
} from "lucide-react";

import Skeleton from "@/components/ui/Skeleton/Skeleton";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import NotFound from "@/components/ui/NotFound/NotFound";
import { useModalHeaderSlot } from "@/components/ui/Modal/Modal";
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
import { ActivityForm } from "@/modules/activities/components/ActivityFormModal/ActivityForm/ActivityForm";
import { CallForm } from "@/modules/application-calls/components/CallForm/CallForm";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { useAttendanceModal } from "@/modules/attendance/providers/attendance-provider";
import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import CallDetailActions from "@/modules/application-calls/components/CallDetailActions/CallDetailActions";
import { applicationCallsApi } from "@/modules/application-calls/api";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";

import styles from "./ActivityDetail.module.css";
import shared from "@/styles/shared.module.css";

type DetailTabId = "description" | "attendees" | "coordination";

interface DetailTab {
  id: DetailTabId;
  label: string;
  badge?: number;
}

interface ActivityDetailProps {
  /** Datos ya cargados por el sheet (hook `useActivity`). */
  result: UseActivityResult;
  /** Renderiza sin card/padding propios (dentro de un panel/sheet). */
  embedded?: boolean;
}

const ATTENDEES_PER_PAGE = 10;

export default function ActivityDetail({
  result,
  embedded = false,
}: ActivityDetailProps) {
  const { activity, loading, error, notFound, refresh } = result;
  const { session, user } = useAuth();
  const { closeActivityDetail } = useActivityDetail();
  const { openAttendance } = useAttendanceModal();
  /** Slot de la cabecera del sheet: aquí se portalan los iconos de editar/eliminar. */
  const headerSlot = useModalHeaderSlot();
  const isCoordinator = session?.role === "coordinador";
  const { byActivity, refresh: refreshCalls, error: callsError } = useApplicationCalls(
    isCoordinator ? "coordinador" : null,
  );
  const [activeTab, setActiveTab] = useState<DetailTabId>("description");
  // Convocatoria en línea (CallForm) en la pestaña «Coordinación».
  const [callOpen, setCallOpen] = useState(false);
  const [callDegrees, setCallDegrees] = useState<number[] | null>(null);
  const [callSubmitting, setCallSubmitting] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileResponse[]>([]);
  /**
   * Edición inline: el body del sheet muestra `ActivityForm` en lugar de las
   * pestañas (sin segundo `<dialog>` encima). Los iconos ✎/🗑 de la cabecera
   * se ocultan mientras está activo.
   */
  const [editing, setEditing] = useState(false);
  const editFormRef = useRef<HTMLElement>(null);
  const editFormId = useId();
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attendeesPage, setAttendeesPage] = useState(1);

  const call = useMemo(
    () => (activity ? byActivity.get(String(activity.id)) : undefined),
    [activity, byActivity],
  );

  const tabs = useMemo<DetailTab[]>(() => {
    const baseTabs: DetailTab[] = [
      { id: "description", label: "Descripción" },
      {
        id: "attendees",
        label: "Asistentes",
        badge: activity?.attendees?.length ?? 0,
      },
    ];

    if (isCoordinator) {
      baseTabs.push({ id: "coordination", label: "Coordinación" });
    }

    return baseTabs;
  }, [activity?.attendees?.length, isCoordinator]);

  const currentTab: DetailTabId = useMemo(() => {
    if (tabs.some((tab) => tab.id === activeTab)) {
      return activeTab;
    }
    return "description";
  }, [activeTab, tabs]);

  /** Apaga el panel de convocatoria y limpia la selección de carreras. */
  const cancelCallForm = () => {
    setCallOpen(false);
    setCallDegrees(null);
    setCallError(null);
  };

  /** Solo el switch del CallForm; al apagarlo se descarta la selección. */
  const handleToggleCall = (checked: boolean) => {
    setCallOpen(checked);
    if (!checked) setCallDegrees(null);
  };

  const attendees = useMemo(
    () => activity?.attendees ?? [],
    [activity?.attendees],
  );

  const totalAttendeePages = Math.max(
    1,
    Math.ceil(attendees.length / ATTENDEES_PER_PAGE),
  );

  const safeAttendeesPage = Math.min(attendeesPage, totalAttendeePages);

  const paginatedAttendees = useMemo(() => {
    const start = (safeAttendeesPage - 1) * ATTENDEES_PER_PAGE;
    return attendees.slice(start, start + ATTENDEES_PER_PAGE);
  }, [attendees, safeAttendeesPage]);

  // Reinicia a la página 1 cuando cambia la actividad o el número de asistentes
  useEffect(() => {
    setAttendeesPage(1);
  }, [activity?.id, attendees.length]);

  // El sheet reutiliza este componente al cambiar de actividad: el panel de
  // convocatoria vuelve a empezar cerrado y sin selección.
  useEffect(() => {
    setCallOpen(false);
    setCallDegrees(null);
    setCallSubmitting(false);
    setCallError(null);
    setEditing(false);
  }, [activity?.id]);

  // Al entrar en edición, el foco va al primer campo. `data-autofocus` solo lo
  // consume el efecto de apertura del Modal (open/focusKey), no al montar el
  // form dentro de un diálogo ya abierto.
  useEffect(() => {
    if (!editing) return;
    editFormRef.current
      ?.querySelector<HTMLElement>("[data-autofocus]")
      ?.focus();
  }, [editing]);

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
    setEditing(false);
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

  /**
   * Crea la convocatoria desde el CallForm inline de la pestaña
   * «Coordinación». Misma validación que tenía el modal: `null` en el
   * multiselect significa «todas las carreras», pero una lista vacía no.
   */
  const handleOpenCall = async () => {
    if (!user) {
      setCallError("Sesión requerida para abrir una convocatoria.");
      return;
    }

    if (callDegrees !== null && callDegrees.length === 0) {
      setCallError("Selecciona al menos una carrera o deja «Todas las carreras» activo.");
      return;
    }

    setCallSubmitting(true);
    setCallError(null);
    try {
      await applicationCallsApi.create(user, {
        activityId: String(activity.id),
        degreeIds: callDegrees ?? [],
      });
      await refreshCalls();
      cancelCallForm();
    } catch (err: unknown) {
      console.error("Error al abrir la convocatoria:", err);
      setCallError(
        err instanceof Error ? err.message : "No se pudo abrir la convocatoria.",
      );
    } finally {
      setCallSubmitting(false);
    }
  };

  /**
   * Iconos de editar/eliminar que se portalan al slot de la cabecera del
   * sheet (al lado del ×). Se ocultan mientras dura la edición inline.
   */
  const headerActions =
    !editing && (editable || deletable) ? (
      <div className={styles["header-actions"]}>
        {editable && (
          <button
            type="button"
            className={styles["header-actions__btn"]}
            onClick={() => setEditing(true)}
            aria-label="Editar actividad"
            title="Editar actividad"
          >
            <Pencil size={18} aria-hidden="true" />
          </button>
        )}
        {deletable && (
          <button
            type="button"
            className={`${styles["header-actions__btn"]} ${styles["header-actions__btn--danger"]}`}
            onClick={() => void handleDeleteActivity()}
            disabled={deleting}
            aria-label="Eliminar actividad"
            title="Eliminar actividad"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    ) : null;

  return (
    <>
      {headerSlot &&
        headerActions &&
        createPortal(headerActions, headerSlot)}
      <div
        className={`${shared.card} ${styles.detail}${
          embedded ? ` ${styles["detail--embedded"]}` : ""
        }`}
      >
        {/* En edición se oculta: el formulario trae su propio título/campos. */}
        <header className={styles.header} hidden={editing}>
          <h1 className={styles.title}>{activity.title}</h1>
          {activity.status && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <InfoIcon size={18} />
                Estado
              </span>
              <div className={styles.status}>
                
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
          {typeof activity.hourlyPayment === "number" && (
            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <DollarSign size={18} />
                Pago por hora
              </span>
              <span className={styles.tag}>{formatPayment(activity.hourlyPayment)}</span>
            </div>
          )}
        </header>

        <div
          className={styles.tablist}
          role="tablist"
          aria-label="Secciones de la actividad"
          hidden={editing}
        >
          {tabs.map((tab) => {
            const isSelected = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={`${styles.tab}${isSelected ? ` ${styles["tab--active"]}` : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className={styles.tab__badge}>{tab.badge}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className={styles["tabpanel-container"]}>
          {editing && (
            <section
              ref={editFormRef}
              className={`${styles.section} ${styles["section--editing"]}`}
              aria-label="Editar actividad"
            >
              {/* Misma edición que el modal (paso 0, sin convocatoria): solo
                  cambia el contenedor y agrega «Cancelar». */}
              <ActivityForm
                id={editFormId}
                activity={activity}
                onSubmit={handleUpdateActivity}
                onCancel={() => setEditing(false)}
              />
            </section>
          )}
          {!editing && currentTab === "description" && (
            <section
              id="panel-description"
              role="tabpanel"
              aria-labelledby="tab-description"
              className={styles.section}
            >
              {activity.description ? (
                <p className={styles.description}>
                  {activity.description.trim()}
                </p>
              ) : (
                <p className={`${styles.description} ${styles["description--empty"]}`}>
                  Sin descripción
                </p>
              )}

              {/* Antes vivía en el footer del sheet; en edición (pestañas
                  ocultas) desaparece junto con la sección. */}
              {activity.htmlLink && (
                <a
                  className={`${shared["btn-secondary"]} ${styles["description__link"]}`}
                  href={activity.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  Ver en Google Calendar
                </a>
              )}
            </section>
          )}
          {!editing && currentTab === "attendees" && (
            <section
              id="panel-attendees"
              role="tabpanel"
              aria-labelledby="tab-attendees"
              className={styles.section}
            >
              {attendees.length > 0 ? (
                <>
                  <ul className={styles.attendees}>
                    {paginatedAttendees.map((email) => {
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

                  {attendees.length > ATTENDEES_PER_PAGE && (
                    <nav
                      className={styles.pagination}
                      aria-label="Paginación de asistentes"
                    >
                      <span className={styles.pagination__info}>
                        Página {safeAttendeesPage} de {totalAttendeePages}
                      </span>

                      <div className={styles.pagination__actions}>
                        <button
                          type="button"
                          className={styles.pagination__btn}
                          onClick={() =>
                            setAttendeesPage((prev) => Math.max(1, prev - 1))
                          }
                          disabled={safeAttendeesPage <= 1}
                          aria-label="Página anterior de asistentes"
                        >
                          <ChevronLeft size={16} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          className={styles.pagination__btn}
                          onClick={() =>
                            setAttendeesPage((prev) =>
                              Math.min(totalAttendeePages, prev + 1),
                            )
                          }
                          disabled={safeAttendeesPage >= totalAttendeePages}
                          aria-label="Página siguiente de asistentes"
                        >
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </nav>
                  )}
                </>
              ) : (
                <p className={`${styles.description} ${styles["description--empty"]}`}>
                  Sin asistentes registrados
                </p>
              )}
            </section>
          )}
          
          {!editing && currentTab === "coordination" && isCoordinator && (
            <section
              id="panel-coordination"
              role="tabpanel"
              aria-labelledby="tab-coordination"
              className={styles.section}
            >
              {callsError && (
                <p className={styles.description}>{callsError}</p>
              )}
              {actionError && (
                <p className={styles["action-error"]} role="alert">
                  {actionError}
                </p>
              )}
              <div className={styles["coordination-actions"]}>
                {call && <CallDetailActions call={call} />}

                {!call && (
                  <div className={styles["call-panel"]}>
                    <CallForm
                      open={callOpen}
                      value={callDegrees}
                      onToggleOpen={handleToggleCall}
                      onChange={setCallDegrees}
                    />

                    {callOpen && (
                      <div className={styles["call-panel__actions"]}>
                        <button
                          type="button"
                          className={shared["btn-primary"]}
                          onClick={() => void handleOpenCall()}
                          disabled={callSubmitting}
                        >
                          <Megaphone size={16} aria-hidden="true" />
                          {callSubmitting ? "Abriendo…" : "Abrir convocatoria"}
                        </button>
                        <button
                          type="button"
                          className={shared["btn-secondary"]}
                          onClick={cancelCallForm}
                          disabled={callSubmitting}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}

                    {callError && (
                      <p className={styles["action-error"]} role="alert">
                        {callError}
                      </p>
                    )}
                  </div>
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
      </div>
    </>
  );
}
