"use client";

/**
 * Ficha de detalle de una actividad.
 *
 * Se monta dentro del side sheet de detalle (`ActivityDetailSheet`), que
 * reemplazó a la antigua página `/actividades/detalle?id=…`.
 *
 * Es el **orquestador**: carga los datos (vía `result`, que el sheet llena
 * con `useActivity`), distingue los tres estados de carga (skeleton, 404,
 * fallo con reintento) y compone las pestañas. La lógica vive en hooks
 * (`useActivityEdit`, `useActivityDelete`, `useCallForm`,
 * `useEmbeddedAttendance`, `useAttendeesPagination`, `useStaffProfiles`) y
 * el JSX por bloques en subcomponentes (`ActivityHeaderActions`,
 * `ConvocatoriaTab`, `attendees/*`).
 *
 * Los controles de **editar/eliminar** se portalan al slot de la cabecera
 * del sheet (`useModalHeaderSlot`, al lado del ×). Al editar, el body
 * reemplaza las pestañas por el `ActivityForm` en línea (sin un segundo
 * `<dialog>` encima) y los iconos de la cabecera se ocultan.
 *
 * Con `embedded` va "al ras" dentro del panel: sin card, borde ni padding
 * propios (los aporta el shell del sheet).
 */
import { useMemo, useState } from "react";
import {
  CalendarIcon,
  TagIcon,
  InfoIcon,
  DollarSign,
  ExternalLink,
  UserPlus,
} from "lucide-react";

import Skeleton from "@/components/ui/Skeleton/Skeleton";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import NotFound from "@/components/ui/NotFound/NotFound";
import { useModalHeaderSlot } from "@/components/ui/Modal/Modal";
import type { UseActivityResult } from "@/modules/activities/hooks/useActivity";
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
} from "@/modules/activities/types/activity";
import {
  formatActivityDate,
  isActivityFinished,
} from "@/modules/activities/lib/date";
import { formatPayment } from "@/modules/activities/lib/payment";
import { ActivityForm } from "@/modules/activities/components/ActivityFormModal/ActivityForm/ActivityForm";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useActivityEdit } from "@/modules/activities/hooks/useActivityEdit";
import { useActivityDelete } from "@/modules/activities/hooks/useActivityDelete";
import { useCallForm } from "@/modules/activities/hooks/useCallForm";
import { useEmbeddedAttendance } from "@/modules/activities/hooks/useEmbeddedAttendance";
import {
  useAttendeesPagination,
  ATTENDEES_PER_PAGE,
} from "@/modules/activities/hooks/useAttendeesPagination";
import { useStaffProfiles } from "@/modules/activities/hooks/useStaffProfiles";
import { useInviteLaborantesSheet } from "@/modules/activities/hooks/useInviteLaborantesSheet";
import { useStaffProfileSheet } from "@/modules/student-staff/hooks/useStaffProfileSheet";
import ActivityHeaderActions from "@/modules/activities/components/ActivityDetail/ActivityHeaderActions";
import ConvocatoriaTab from "@/modules/activities/components/ActivityDetail/ConvocatoriaTab";
import AttendanceToolbar from "@/modules/activities/components/ActivityDetail/attendees/AttendanceToolbar";
import AttendeesList from "@/modules/activities/components/ActivityDetail/attendees/AttendeesList";
import PendingInvitationsList from "@/modules/activities/components/ActivityDetail/attendees/PendingInvitationsList";
import Pagination from "@/modules/activities/components/ActivityDetail/attendees/Pagination";
import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import { useCallApplicantsSheet } from "@/modules/application-calls/hooks/useCallApplicantsSheet";
import { useCloseCall } from "@/modules/application-calls/hooks/useCloseCall";
import { useActivityInvitations } from "@/modules/invitations/hooks/useActivityInvitations";
import AttendanceForm from "@/modules/attendance/components/AttendanceForm/AttendanceForm";

import styles from "./ActivityDetail.module.css";
import shared from "@/styles/shared.module.css";

type DetailTabId = "description" | "attendees" | "convocatoria";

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

export default function ActivityDetail({
  result,
  embedded = false,
}: ActivityDetailProps) {
  const { activity, loading, error, notFound, refresh } = result;
  const { session } = useAuth();
  /** Slot de la cabecera del sheet: aquí se portalan los iconos de editar/eliminar. */
  const headerSlot = useModalHeaderSlot();
  const isCoordinator = session?.role === "coordinador";

  const { byActivity, refresh: refreshCalls, error: callsError } =
    useApplicationCalls(isCoordinator ? "coordinador" : null);

  // ── Lógica por responsabilidad (hooks) ──────────────────────────────
  const {
    editing,
    setEditing,
    editFormRef,
    editFormId,
    editable,
    handleUpdateActivity,
  } = useActivityEdit({ activity, refresh });
  const { deleting, actionError, deletable, handleDeleteActivity } =
    useActivityDelete({ activity });
  const callForm = useCallForm({ activity, refreshCalls });
  const {
    canRegisterAttendance,
    attendanceData,
    attendanceOpen,
    setAttendanceOpen,
    handleAttendanceDirtyChange,
    handleAttendanceSaved,
    attendanceStatusByEmail,
    attendanceMeta,
    attendanceTotals,
    confirmDiscardAttendance,
    toggleAttendance,
  } = useEmbeddedAttendance({ activity, isCoordinator });
  const staffProfiles = useStaffProfiles(isCoordinator);
  // Perfil del laborante en una hoja apilada sobre este sheet («Volver»).
  const { openStaffProfile } = useStaffProfileSheet();
  // Invitación directa (sin convocatoria) en otra hoja apilada.
  const { openInviteLaborantes } = useInviteLaborantesSheet();
  // Gestión de postulaciones de la convocatoria en otra hoja apilada.
  const { openCallApplicants } = useCallApplicantsSheet();
  // Cierre de la convocatoria (confirmación + 409) del orquestador: el tab
  // se desmonta al cambiar de pestaña, igual que `useCallForm`.
  const {
    closing: closingCall,
    error: closeCallError,
    closeCall,
  } = useCloseCall({ refresh: refreshCalls });
  // Invitaciones de la actividad: alimentan la lista de pendientes de respuesta.
  const invitationsActivityId =
    isCoordinator && activity?.id != null ? String(activity.id) : null;
  const {
    invitations: activityInvitations,
    error: invitationsError,
    refresh: refreshActivityInvitations,
  } = useActivityInvitations(invitationsActivityId);

  // ── Asistentes (lista + paginación) ────────────────────────────────
  // Además de `activity.attendees` (correos de Calendar), incluye a quienes
  // aceptaron una invitación directa: también quedaron asignados a la actividad.
  const acceptedInvitations = useMemo(
    () => activityInvitations.filter((inv) => inv.status === "aceptada"),
    [activityInvitations],
  );
  // Invitaciones aún sin respuesta: sus laborantes se excluyen del dropdown
  // del selector y se listan en «Invitados» como pendientes (no se reinvita).
  const pendingInvitationEmails = useMemo(
    () =>
      activityInvitations
        .filter((inv) => inv.status === "pendiente")
        .map((inv) => inv.staffEmail)
        .filter((email): email is string => Boolean(email)),
    [activityInvitations],
  );
  const attendees = useMemo(() => {
    const base = activity?.attendees ?? [];
    const seen = new Set(base.map((email) => email.toLowerCase()));
    const acceptedEmails = acceptedInvitations
      .map((inv) => inv.staffEmail)
      .filter((email): email is string => Boolean(email))
      .filter((email) => {
        const key = email.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    return [...base, ...acceptedEmails];
  }, [activity?.attendees, acceptedInvitations]);

  // ── Navegación de pestañas ─────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<DetailTabId>("description");

  const tabs = useMemo<DetailTab[]>(() => {
    const baseTabs: DetailTab[] = [
      { id: "description", label: "Descripción" },
      {
        id: "attendees",
        label: "Asistentes",
        badge: attendees.length,
      },
    ];

    if (isCoordinator) {
      baseTabs.push({ id: "convocatoria", label: "Convocatoria" });
    }

    return baseTabs;
  }, [attendees.length, isCoordinator]);

  const currentTab: DetailTabId = useMemo(() => {
    if (tabs.some((tab) => tab.id === activeTab)) {
      return activeTab;
    }
    return "description";
  }, [activeTab, tabs]);

  /** Cambia de pestaña; con asistencia sin guardar, pide confirmación. */
  const handleSelectTab = (tabId: DetailTabId) => {
    if (tabId === currentTab) return;
    if (!confirmDiscardAttendance()) return;
    if (tabId !== "attendees") setAttendanceOpen(false);
    setActiveTab(tabId);
  };

  // ── Asistentes (paginación) ─────────────────────────────────────────
  const {
    page: attendeesPage,
    totalPages: totalAttendeePages,
    paginatedAttendees,
    setPage: setAttendeesPage,
  } = useAttendeesPagination({ attendees, resetKey: activity?.id });

  // ── Convocatoria ────────────────────────────────────────────────────
  const call = useMemo(
    () => (activity ? (byActivity.get(String(activity.id)) ?? null) : null),
    [activity, byActivity],
  );

  /** Iconos ✎/🗑 con la confirmación de asistencia pendiente. */
  const handleEditClick = () => {
    if (!confirmDiscardAttendance()) return;
    setEditing(true);
  };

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

  return (
    <>
      <ActivityHeaderActions
        headerSlot={headerSlot}
        editing={editing}
        editable={editable}
        deletable={deletable}
        deleting={deleting}
        onEdit={handleEditClick}
        onDelete={() => void handleDeleteActivity()}
      />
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
              <span className={styles.tag}>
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
              <span className={styles.tag}>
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
              <span className={styles.tag}>
                {formatPayment(activity.hourlyPayment)}
              </span>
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
                onClick={() => handleSelectTab(tab.id)}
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
          {/* Error de acciones (p. ej. eliminar): visible en cualquier pestaña. */}
          {actionError && (
            <p className={styles["action-error"]} role="alert">
              {actionError}
            </p>
          )}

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
                <p
                  className={`${styles.description} ${styles["description--empty"]}`}
                >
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
              {!attendanceOpen && (
                <AttendanceToolbar
                  totals={
                    canRegisterAttendance && attendanceData
                      ? attendanceTotals
                      : null
                  }
                  canRegister={isCoordinator && canRegisterAttendance}
                  open={attendanceOpen}
                  onToggle={toggleAttendance}
                />
              )}

              {/* Invitación directa (sin convocatoria): abre otra hoja
                  apilada sobre el detalle. Solo mientras la actividad siga
                  disponible para invitar (programada y sin terminar). */}
              {!attendanceOpen &&
                isCoordinator &&
                activity.id != null &&
                !isActivityFinished(activity) && (
                  <div className={styles.inviteActions}>
                    <button
                      type="button"
                      className={shared["btn-secondary"]}
                      onClick={() =>
                        openInviteLaborantes({
                          activityId: String(activity.id),
                          activityTitle: activity.title,
                          startDateTime: activity.start,
                          endDateTime: activity.end,
                          excludeEmails: attendees,
                          disabledEmails: pendingInvitationEmails,
                          onInvited: () => void refreshActivityInvitations(),
                        })
                      }
                    >
                      <UserPlus size={16} aria-hidden="true" />
                      Invitar laborantes
                    </button>
                  </div>
                )}

              {!attendanceOpen && isCoordinator && invitationsError && (
                <div
                  className={styles["pendingInvitations__notice"]}
                  role="alert"
                >
                  <span>{invitationsError}</span>
                  <button
                    type="button"
                    className={shared["btn-secondary"]}
                    onClick={() => void refreshActivityInvitations()}
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {!attendanceOpen && isCoordinator && (
                <PendingInvitationsList
                  invitations={activityInvitations}
                  staffProfiles={staffProfiles}
                  onSelectProfile={openStaffProfile}
                />
              )}

              {/* Solo en actividades vigentes (pendientes o en curso): en las
                  pasadas el bloque «Aceptados» con su hint «ya aceptaron…»
                  induce a pensar que aún se puede invitar. */}
              {!attendanceOpen && !isActivityFinished(activity) && (
                <div className={styles.attendeesHeader}>
                  <div className={styles["attendeesHeader__titleRow"]}>
                    <h3 className={styles["attendeesHeader__title"]}>
                      Aceptados
                    </h3>
                    <span
                      className={styles["attendeesHeader__count"]}
                      aria-label={`${attendees.length} aceptado(s)`}
                    >
                      {attendees.length}
                    </span>
                  </div>
                  <p className={styles["attendeesHeader__hint"]}>
                    Laborantes que ya aceptaron la invitación o están asignados
                    a la actividad.
                  </p>
                </div>
              )}

              {attendanceOpen && isCoordinator && activity.id != null ? (
                <AttendanceForm
                  activityId={String(activity.id)}
                  activityMeta={attendanceMeta}
                  onClose={() => setAttendanceOpen(false)}
                  onDirtyChange={handleAttendanceDirtyChange}
                  onSaved={handleAttendanceSaved}
                />
              ) : attendees.length > 0 ? (
                <AttendeesList
                  attendees={paginatedAttendees}
                  staffProfiles={staffProfiles}
                  acceptedInvitations={acceptedInvitations}
                  statusByEmail={attendanceStatusByEmail}
                  showStatus={canRegisterAttendance && attendanceData != null}
                  onSelectProfile={openStaffProfile}
                />
              ) : (
                <p
                  className={`${styles.description} ${styles["description--empty"]}`}
                >
                  Sin aceptados registrados
                </p>
              )}

              {!attendanceOpen && attendees.length > ATTENDEES_PER_PAGE && (
                <Pagination
                  page={attendeesPage}
                  totalPages={totalAttendeePages}
                  onPageChange={setAttendeesPage}
                />
              )}
            </section>
          )}

          {!editing && currentTab === "convocatoria" && isCoordinator && (
            <ConvocatoriaTab
              call={call}
              callsError={callsError}
              callForm={callForm}
              onOpenApplicants={() => {
                if (!call) return;
                openCallApplicants({
                  call,
                  activityTitle: activity.title,
                  activityDate: activity.start
                    ? formatActivityDate(activity.start)
                    : undefined,
                  onChanged: () => void refreshCalls(),
                  onConfirmedSelection: () => void refreshCalls(),
                });
              }}
              onCloseCall={() => {
                if (!call) return;
                void closeCall(call.idCall);
              }}
              closingCall={closingCall}
              closeCallError={closeCallError}
            />
          )}
        </div>
      </div>
    </>
  );
}
