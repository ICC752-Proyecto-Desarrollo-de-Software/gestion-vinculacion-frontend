"use client";

/**
 * Vista de «Convocatorias e Invitaciones» para el perfil coordinador.
 *
 * Compone dos secciones con datos reales:
 *  - «Invitaciones directas a laborantes»: al elegir una actividad se consultan
 *    sus invitaciones (`GET /application-call/invitations/activity/{id}` vía
 *    `useActivityInvitations`), con estados `pendiente`/`aceptada`/`rechazada`.
 *    La creación ocurre en el formulario de actividad (paso «Invitar
 *    laborantes»); aquí solo se revisa su estado.
 *  - «Convocatorias de actividades»: `useApplicationCalls("coordinador")` con
 *    modal de postulantes y confirmación de selección.
 *
 * Los filtros del encabezado segmentan por sección (mismos que la vista
 * laborante):
 *  - Todas: invitaciones directas + convocatorias.
 *  - Invitaciones: solo las invitaciones directas.
 *  - Convocatorias: solo las convocatorias.
 *
 * TODO: filtros por estado dentro de cada lista (sección «Invitaciones»:
 * pendiente/aceptada/rechazada vía `InvitationStatus`; sección «Convocatorias»:
 * abierta/cerrada vía `callStatus` — ahí vuelven los chips Abiertas/Cerradas).
 * Acá se agregarían los `useMemo` de subconjunto y sus chips junto a los de
 * sección.
 *
 * La presentación es espejo de la vista laborante: mismos chips, contadores
 * `shared["info-chip"]`, secciones con `shared.card` y tarjetas con la anatomía
 * de `InvitationCard`/`CallCard` (icono de estado + tags + línea de fechas).
 */

import { useMemo, useState } from "react";
import {
  CalendarIcon,
  Clock,
  GraduationCap,
  MailCheck,
  MailClock,
  MailX,
  MapPin,
  Megaphone,
  Users,
} from "lucide-react";

import { hasStatus } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi } from "@/modules/application-calls/api";
import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import { useActivityInvitations } from "@/modules/invitations/hooks/useActivityInvitations";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { totalApplications } from "@/modules/application-calls/api/application-calls.mapper";
import {
  ACTIVITY_TYPE_LABELS,
  type Activity,
} from "@/modules/activities/types/activity";
import type { Invitation, InvitationStatus } from "../../api";
import CallApplicantsModal from "@/modules/application-calls/components/CallApplicantsModal/CallApplicantsModal";
import shared from "@/styles/shared.module.css";
import styles from "./CoordinadorInvitations.module.css";
import { formatFecha } from "../../lib/format";

/** Filtros de sección de la vista coordinador. */
type FilterType = "todas" | "invitaciones" | "convocatorias";

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "invitaciones", label: "Invitaciones" },
  { id: "convocatorias", label: "Convocatorias" },
];

/** Icono/label/color del estado de una invitación (igual que `InvitationCard`). */
const INVITATION_ICON: Record<
  InvitationStatus,
  { label: string; className: string; Icon: typeof MailClock }
> = {
  pendiente: {
    label: "Pendiente",
    className: "icon__wrapper--pending",
    Icon: MailClock,
  },
  aceptada: {
    label: "Aceptada",
    className: "icon__wrapper--accepted",
    Icon: MailCheck,
  },
  rechazada: {
    label: "Rechazada",
    className: "icon__wrapper--rejected",
    Icon: MailX,
  },
};

export default function CoordinadorInvitations() {
  const { user } = useAuth();
  const { calls, loading, error, refresh } = useApplicationCalls("coordinador");
  const { activities } = useActivities();

  const [filter, setFilter] = useState<FilterType>("todas");
  const [closingCallId, setClosingCallId] = useState<number | null>(null);
  const [callActionError, setCallActionError] = useState<string | null>(null);
  // Se guarda solo el id: el objeto se deriva de `calls` en cada render, de modo
  // que un `refresh()` del hook llegue al modal actualizado (sin snapshot).
  const [activeCallId, setActiveCallId] = useState<number | null>(null);
  const activeCall = useMemo(
    () => calls.find((c) => c.idCall === activeCallId) ?? null,
    [calls, activeCallId],
  );

  // Actividad elegida para revisar sus invitaciones directas.
  const [invActivityId, setInvActivityId] = useState<string>("");
  const {
    invitations,
    loading: loadingInv,
    error: errorInv,
    refresh: refreshInv,
  } = useActivityInvitations(invActivityId || null);

  // Mapeo activityId → actividad de calendario
  const activitiesById = useMemo(() => {
    const map = new Map<string, Activity>();
    for (const act of activities) {
      if (act.id != null) {
        map.set(String(act.id), act);
      }
    }
    return map;
  }, [activities]);

  // Opciones del selector: ordenadas por inicio ascendente (más próximas primero).
  const activityOptions = useMemo(() => {
    return [...activities]
      .filter((act) => act.id != null)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [activities]);

  // TODO: filtros por estado dentro de cada lista (sección «Invitaciones»:
  // pendiente/aceptada/rechazada; sección «Convocatorias»: abierta/cerrada).
  // Acá se agregarían los `useMemo` de subconjunto y sus chips junto a los de
  // sección.
  const counts: Record<FilterType, number> = {
    todas: invitations.length + calls.length,
    invitaciones: invitations.length, // 0 hasta elegir una actividad
    convocatorias: calls.length,
  };

  const mostrarInvitaciones =
    filter === "todas" || filter === "invitaciones";
  const mostrarConvocatorias =
    filter === "todas" || filter === "convocatorias";

  const handleCloseCall = async (idCall: number) => {
    if (!user || closingCallId !== null) return;

    const confirmed = window.confirm(
      "¿Cerrar la convocatoria? Las postulaciones aceptadas que no hayan sido aprobadas pasarán a lista de espera. Esta acción no se puede deshacer.",
    );
    if (!confirmed) return;

    setCallActionError(null);
    setClosingCallId(idCall);
    try {
      await applicationCallsApi.closeCall(user, idCall);
      await refresh();
    } catch (err: unknown) {
      console.error("Error al cerrar la convocatoria:", err);
      if (hasStatus(err, 409)) {
        setCallActionError("La convocatoria ya fue cerrada previamente.");
        await refresh();
      } else {
        setCallActionError(
          err instanceof Error
            ? err.message
            : "No se pudo cerrar la convocatoria.",
        );
      }
    } finally {
      setClosingCallId(null);
    }
  };

  return (
    <div className={styles.invitaciones}>
      {/* Encabezado */}
      <header className={styles["invitaciones__header"]}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>
            Convocatorias e Invitaciones
          </h1>
        </div>

        {/* Filtros por sección (espejo de LaboranteInvitations) */}
        <div className={styles.invitaciones__filters}>
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              className={`${styles.invitaciones__filter} ${
                filter === id ? styles["invitaciones__filter--active"] : ""
              }`}
              onClick={() => setFilter(id)}
            >
              {label} ({counts[id]})
            </button>
          ))}
        </div>
      </header>

      {/* Sección 1: Invitaciones directas (GET /invitations/activity/{id}) */}
      {mostrarInvitaciones && (
        <section className={`${shared.card} ${styles.invitaciones__section}`}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Invitaciones directas a laborantes
              </h2>
              {!loadingInv && !errorInv && (
                <div className={`${shared["info-chip"]}${invitations.length === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}>
                  <span className={shared["info-chip__count"]}>
                    {invitations.length}
                  </span>
                  <span>Enviadas</span>
                </div>
              )}
            </div>
          </div>

          <label
            className={styles["invitaciones__section-meta"]}
            htmlFor="inv-activity-select"
          >
            Selecciona una actividad para ver quiénes fueron invitados y su
            respuesta:
          </label>
          <select
            id="inv-activity-select"
            className={shared.input}
            value={invActivityId}
            onChange={(e) => setInvActivityId(e.target.value)}
          >
            <option value="">Elige una actividad…</option>
            {activityOptions.map((act) => (
              <option key={String(act.id)} value={String(act.id)}>
                {act.title} · {formatFecha(act.start)}
              </option>
            ))}
          </select>

          <div className={styles.invitaciones__list}>
            {loadingInv && (
              <>
                <div className={styles.invitaciones__skeleton} aria-hidden />
                <div className={styles.invitaciones__skeleton} aria-hidden />
              </>
            )}

            {!loadingInv && errorInv && (
              <div
                className={`${styles.invitaciones__notice} ${styles["invitaciones__notice--error"]}`}
                role="alert"
              >
                <span>{errorInv}</span>
                <button
                  type="button"
                  className={shared["btn-primary"]}
                  onClick={() => void refreshInv()}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!loadingInv && !errorInv && invActivityId !== "" && (
              <InvitationList invitations={invitations} />
            )}

            {!loadingInv && !errorInv && invActivityId === "" && (
              <p className={styles.invitaciones__empty}>
                Elige una actividad para revisar sus invitaciones directas. Para
                invitar laborantes, hazlo desde el calendario en el formulario de
                actividad, paso «Invitar laborantes».
              </p>
            )}
          </div>
        </section>
      )}

      {/* Sección 2: Convocatorias de actividades */}
      {mostrarConvocatorias && (
        <section className={`${shared.card} ${styles.invitaciones__section}`}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Convocatorias de actividades
              </h2>
              {!loading && !error && (
                <div className={`${shared["info-chip"]}${calls.length === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}>
                  <span className={shared["info-chip__count"]}>
                    {calls.length}
                  </span>
                  <span>Total</span>
                </div>
              )}
            </div>
          </div>

          {callActionError && (
            <div
              className={`${styles.invitaciones__notice} ${styles["invitaciones__notice--error"]}`}
              role="alert"
            >
              <span>{callActionError}</span>
              <button
                type="button"
                className={shared["btn-secondary"]}
                onClick={() => setCallActionError(null)}
              >
                Descartar
              </button>
            </div>
          )}

          <div className={styles.invitaciones__list}>
            {loading && (
              <>
                <div className={styles.invitaciones__skeleton} aria-hidden />
                <div className={styles.invitaciones__skeleton} aria-hidden />
                <div className={styles.invitaciones__skeleton} aria-hidden />
              </>
            )}

            {!loading && error && (
              <div
                className={`${styles.invitaciones__notice} ${styles["invitaciones__notice--error"]}`}
                role="alert"
              >
                <span>{error}</span>
                <button
                  type="button"
                  className={shared["btn-primary"]}
                  onClick={() => void refresh()}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!loading && !error && calls.length === 0 && (
              <p className={styles.invitaciones__empty}>
                No hay convocatorias registradas por ahora.
              </p>
            )}

            {!loading &&
              !error &&
              calls.map((call) => {
                const activity = activitiesById.get(call.activityId);
                const activityTitle =
                  activity?.title ??
                  `Actividad (${call.activityId.slice(0, 10)}...)`;
                const activityDate = activity?.start ?? call.callCreatedAt;
                const totalApps = totalApplications(call.counts);
                const isClosed = call.callStatus === "cerrada";
                const carrerasLabel =
                  call.degreeIds.length === 0
                    ? "Abierta a todas las carreras"
                    : `${call.degreeIds.length} carrera(s) habilitada(s)`;
                const resumenLabel = !isClosed
                  ? `${call.counts.aceptada} laborante(s) esperan revisión`
                  : `${call.counts.seleccionada} seleccionado(s), ${call.counts.en_espera} en lista de espera`;

                return (
                  <article
                    key={call.idCall}
                    className={styles["invitaciones__card"]}
                  >
                    <div className={styles.content}>
                      <div
                        className={`${styles["icon__wrapper"]} ${
                          styles[
                            isClosed
                              ? "icon__wrapper--muted"
                              : "icon__wrapper--info"
                          ]
                        }`}
                      >
                        <Megaphone size={24} strokeWidth={1.8} />
                        <span className={styles["icon__label"]}>
                          {isClosed ? "Cerrada" : "Abierta"}
                        </span>
                      </div>

                      <div className={styles.details}>
                        <div className={styles.header}>
                          <h4 className={styles.title}>{activityTitle}</h4>
                        </div>

                        <div className={styles.tags}>
                          {activity?.activityType && (
                            <div className={`${styles.tag} ${styles.type}`}>
                              {ACTIVITY_TYPE_LABELS[activity.activityType]}
                            </div>
                          )}
                          <span className={styles.tag}>
                            <CalendarIcon size={13} />
                            <span>{formatFecha(activityDate)}</span>
                          </span>
                          {activity?.location && (
                            <span
                              className={`${styles.tag} ${styles.location}`}
                            >
                              <MapPin size={13} />
                              <span>{activity.location}</span>
                            </span>
                          )}
                          <span className={styles.tag}>
                            <Users size={13} />
                            <span>
                              {totalApps}{" "}
                              {totalApps === 1 ? "postulación" : "postulaciones"}
                            </span>
                          </span>
                        </div>

                        <div className={styles.dates}>
                          <p className={styles.date}>
                            {carrerasLabel} · {resumenLabel}
                          </p>
                        </div>
                        
                        <span className={styles.created}>
                          <Clock size={14} />
                          Creada el {formatFecha(call.callCreatedAt)}
                        </span>
                        
                      </div>

                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={shared["btn-primary"]}
                          onClick={() => setActiveCallId(call.idCall)}
                        >
                          <Users size={16} />
                          {!isClosed ? "Gestionar postulantes" : "Ver postulantes"}
                        </button>
                        {!isClosed && (
                          <button
                            type="button"
                            className={shared["btn-danger"]}
                            onClick={() => void handleCloseCall(call.idCall)}
                            disabled={closingCallId !== null}
                            aria-label={`Cerrar convocatoria de ${activityTitle}`}
                          >
                            {closingCallId === call.idCall
                              ? "Cerrando…"
                              : "Cerrar convocatoria"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {/* Modal emergente de postulantes */}
      <CallApplicantsModal
        open={activeCallId !== null}
        onClose={() => setActiveCallId(null)}
        call={activeCall}
        activityTitle={
          activeCall
            ? activitiesById.get(activeCall.activityId)?.title
            : undefined
        }
        activityDate={
          activeCall
            ? formatFecha(
                activitiesById.get(activeCall.activityId)?.start ??
                  activeCall.callCreatedAt,
              )
            : undefined
        }
        onChanged={() => void refresh()}
        onConfirmedSelection={async () => {
          await refresh();
        }}
      />
    </div>
  );
}

/**
 * Listado de invitaciones directas de la actividad seleccionada.
 *
 * Muestra laborante, carrera, estado (`pendiente`/`aceptada`/`rechazada`) y
 * fechas de envío/respuesta, con la misma anatomía que `InvitationCard`
 * (icono de estado + tags + línea de fechas). La creación no vive aquí: se
 * hace en el formulario de actividad (paso «Invitar laborantes»).
 */
function InvitationList({ invitations }: { invitations: Invitation[] }) {
  if (invitations.length === 0) {
    return (
      <p className={styles.invitaciones__empty}>
        Esta actividad aún no tiene invitaciones directas. Invita laborantes
        desde el calendario, en el formulario de actividad.
      </p>
    );
  }

  return (
    <>
      {invitations.map((inv) => {
        const icon = INVITATION_ICON[inv.status];

        return (
          <article key={inv.id} className={styles["invitaciones__card"]}>
            <div className={styles.content}>
              <div
                className={`${styles["icon__wrapper"]} ${styles[icon.className]}`}
              >
                <icon.Icon size={24} strokeWidth={1.8} />
                <span className={styles["icon__label"]}>{icon.label}</span>
              </div>

              <div className={styles.details}>
                <div className={styles.header}>
                  <h4 className={styles.title}>
                    {inv.staffName ?? `Laborante #${inv.staffId}`}
                  </h4>
                </div>

                <div className={styles.tags}>
                  <div className={`${styles.tag} ${styles.type}`}>
                    {ACTIVITY_TYPE_LABELS[inv.activity.type]}
                  </div>
                  <span className={styles.tag}>
                    <CalendarIcon size={13} />
                    <span>{formatFecha(inv.activity.start)}</span>
                  </span>
                  {inv.activityLocation && (
                    <span className={`${styles.tag} ${styles.location}`}>
                      <MapPin size={13} />
                      <span>{inv.activityLocation}</span>
                    </span>
                  )}
                  {inv.staffEmail && (
                    <span className={styles.tag}>
                      <Users size={13} />
                      <span>{inv.staffEmail}</span>
                    </span>
                  )}
                  {inv.degreeName && (
                    <span className={styles.tag}>
                      <GraduationCap size={13} />
                      <span>{inv.degreeName}</span>
                    </span>
                  )}
                </div>

                <div className={styles.dates}>
                  <p className={styles.date}>
                    Invitada el {formatFecha(inv.sentAt)}
                    {inv.respondedAt &&
                      ` · respondida el ${formatFecha(inv.respondedAt)}`}
                  </p>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </>
  );
}
