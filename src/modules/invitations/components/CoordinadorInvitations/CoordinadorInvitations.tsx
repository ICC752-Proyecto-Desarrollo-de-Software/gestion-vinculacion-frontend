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
 */

import { useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Users,
  GraduationCap,
  Clock,
} from "lucide-react";


import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import { useActivityInvitations } from "@/modules/invitations/hooks/useActivityInvitations";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { totalApplications } from "@/modules/application-calls/api/application-calls.mapper";
import type { Activity } from "@/modules/activities/types/activity";
import type { Invitation } from "../../api";
import CallApplicantsModal from "@/modules/application-calls/components/CallApplicantsModal/CallApplicantsModal";
import shared from "@/styles/shared.module.css";
import styles from "./CoordinadorInvitations.module.css";

const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

function formatFecha(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()} • ${hh}:${mm} hrs`;
}

type FilterType = "todas" | "abiertas" | "cerradas";

export default function CoordinadorInvitations() {
  const { calls, loading, error, refresh } = useApplicationCalls("coordinador");
  const { activities } = useActivities();

  const [filter, setFilter] = useState<FilterType>("todas");
  // Se guarda solo el id: el objeto se deriva de `calls` en cada render, de modo
  // que un `refresh()` del hook llega al modal actualizado (sin snapshot).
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

  const abiertasCount = calls.filter((c) => c.callStatus === "abierta").length;
  const cerradasCount = calls.filter((c) => c.callStatus === "cerrada").length;

  const filteredCalls = useMemo(() => {
    return calls.filter((call) => {
      if (filter === "abiertas") return call.callStatus === "abierta";
      if (filter === "cerradas") return call.callStatus === "cerrada";
      return true;
    });
  }, [calls, filter]);

  return (
    <div className={styles.invitaciones}>
      {/* Encabezado */}
      <header className={styles.invitaciones__header}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>Convocatorias e Invitaciones</h1>
        </div>

        {/* Filtros de la vista */}
        <div className={styles.invitaciones__filters}>
          <button
            type="button"
            className={`${styles.invitaciones__filter} ${
              filter === "todas" ? styles["invitaciones__filter--active"] : ""
            }`}
            onClick={() => setFilter("todas")}
          >
            Todas ({calls.length})
          </button>
          <button
            type="button"
            className={`${styles.invitaciones__filter} ${
              filter === "abiertas" ? styles["invitaciones__filter--active"] : ""
            }`}
            onClick={() => setFilter("abiertas")}
          >
            Abiertas ({abiertasCount})
          </button>
          <button
            type="button"
            className={`${styles.invitaciones__filter} ${
              filter === "cerradas" ? styles["invitaciones__filter--active"] : ""
            }`}
            onClick={() => setFilter("cerradas")}
          >
            Cerradas ({cerradasCount})
          </button>
        </div>
      </header>

      {/* Sección 1: Invitaciones directas (GET /invitations/activity/{id}) */}
      <section className={styles.invitaciones__section}>
        <div className={styles["invitaciones__section-header"]}>
          <div className={styles["invitaciones__section-title-group"]}>
            <h2 className={styles["invitaciones__section-title"]}>
              Invitaciones directas a laborantes
            </h2>
            {invActivityId !== "" && !loadingInv && !errorInv && (
              <span
                className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--blue"]}`}
              >
                {invitations.length}{" "}
                {invitations.length === 1 ? "invitación" : "invitaciones"}
              </span>
            )}
          </div>
          <span className={styles["invitaciones__section-meta"]}>
            Asignación directa
          </span>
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
                className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--outline"]}`}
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

      {/* Sección 2: Convocatorias de actividades */}
      <section className={styles.invitaciones__section}>
        <div className={styles["invitaciones__section-header"]}>
          <div className={styles["invitaciones__section-title-group"]}>
            <h2 className={styles["invitaciones__section-title"]}>
              Convocatorias de actividades
            </h2>
            {!loading && !error && (
              <span
                className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--blue"]}`}
              >
                {filteredCalls.length} convocatorias
              </span>
            )}
          </div>
          <span className={styles["invitaciones__section-meta"]}>
            Postulaciones y selección
          </span>
        </div>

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
                className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--outline"]}`}
                onClick={() => void refresh()}
              >
                Reintentar
              </button>
            </div>
          )}

          {!loading && !error && filteredCalls.length === 0 && (
            <p className={styles.invitaciones__empty}>
              No se encontraron convocatorias para el filtro seleccionado.
            </p>
          )}

          {!loading &&
            !error &&
            filteredCalls.map((call) => {
              const activity = activitiesById.get(call.activityId);
              const activityTitle = activity?.title ?? `Actividad (${call.activityId.slice(0, 10)}...)`;
              const activityDate = activity?.start ?? call.callCreatedAt;
              const totalApps = totalApplications(call.counts);
              const isClosed = call.callStatus === "cerrada";

              return (
                <article
                  key={call.idCall}
                  className={`${styles.invitaciones__card} ${
                    !isClosed
                      ? styles["invitaciones__card--accent"]
                      : styles["invitaciones__card--muted"]
                  }`}
                >
                  <header className={styles["invitaciones__card-header"]}>
                    <div className={styles["invitaciones__card-date"]}>
                      <Calendar size={14} />
                      <span>{formatFecha(activityDate)}</span>
                    </div>

                    <span
                      className={`${styles.invitaciones__badge} ${
                        !isClosed
                          ? styles["invitaciones__badge--blue"]
                          : styles["invitaciones__badge--gray"]
                      }`}
                    >
                      {!isClosed ? "Convocatoria Abierta" : "Convocatoria Cerrada"}
                    </span>

                    <span
                      className={`${styles.invitaciones__badge} ${
                        totalApps > 0
                          ? styles["invitaciones__badge--success"]
                          : styles["invitaciones__badge--gray"]
                      }`}
                    >
                      {totalApps > 0 && (
                        <span className={styles["invitaciones__badge-dot-success"]} />
                      )}
                      <Users size={13} style={{ marginRight: "2px" }} />
                      {totalApps} {totalApps === 1 ? "postulación" : "postulaciones"}
                    </span>
                  </header>

                  <div className={styles["invitaciones__card-body"]}>
                    <h3 className={styles["invitaciones__card-title"]}>
                      {activityTitle}
                    </h3>

                    {activity?.location && (
                      <div className={styles["invitaciones__card-location"]}>
                        <MapPin size={14} />
                        <span>{activity.location}</span>
                      </div>
                    )}

                    <div className={styles["invitaciones__card-location"]}>
                      <GraduationCap size={14} />
                      <span>
                        {call.degreeIds.length === 0
                          ? "Abierta a todas las carreras"
                          : `${call.degreeIds.length} carrera(s) habilitada(s)`}
                      </span>
                    </div>

                    <p className={styles["invitaciones__card-description"]}>
                      {!isClosed ? (
                        <span>
                          {call.counts.aceptada} laborante(s) han postulado y esperan
                          revisión.
                        </span>
                      ) : (
                        <span>
                          Selección confirmada: {call.counts.seleccionada} seleccionado(s),{" "}
                          {call.counts.en_espera} en lista de espera.
                        </span>
                      )}
                    </p>
                  </div>

                  <footer className={styles["invitaciones__card-footer"]}>
                    <div className={styles["invitaciones__card-actions"]}>
                      <button
                        type="button"
                        className={`${styles.invitaciones__btn} ${
                          !isClosed
                            ? styles["invitaciones__btn--primary"]
                            : styles["invitaciones__btn--outline"]
                        }`}
                        onClick={() => setActiveCallId(call.idCall)}
                      >
                        <Users size={16} />
                        {!isClosed ? "Gestionar postulantes" : "Ver postulantes"}
                      </button>
                    </div>

                    <div className={styles["invitaciones__card-summary"]}>
                      <Clock size={14} />
                      <span>
                        Creada el {formatFecha(call.callCreatedAt)}
                      </span>
                    </div>
                  </footer>
                </article>
              );
            })}
        </div>
      </section>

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
 * fechas de envío/respuesta. La creación no vive aquí: se hace en el
 * formulario de actividad (paso «Invitar laborantes»).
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
      {invitations.map((inv) => (
        <article
          key={inv.id}
          className={`${styles.invitaciones__card} ${
            inv.status === "pendiente"
              ? styles["invitaciones__card--accent"]
              : styles["invitaciones__card--muted"]
          }`}
        >
          <header className={styles["invitaciones__card-header"]}>
            <div className={styles["invitaciones__card-date"]}>
              <Calendar size={14} />
              <span>{formatFecha(inv.activity.start)}</span>
            </div>

            <span
              className={`${styles.invitaciones__badge} ${
                inv.status === "pendiente"
                  ? styles["invitaciones__badge--warning"]
                  : inv.status === "aceptada"
                    ? styles["invitaciones__badge--success"]
                    : styles["invitaciones__badge--gray"]
              }`}
            >
              {inv.status === "pendiente" && (
                <span className={styles["invitaciones__badge-dot-warning"]} />
              )}
              {inv.status === "aceptada" && (
                <span className={styles["invitaciones__badge-dot-success"]} />
              )}
              {inv.status === "pendiente"
                ? "Pendiente de respuesta"
                : inv.status === "aceptada"
                  ? "Aceptada"
                  : "Rechazada"}
            </span>
          </header>

          <div className={styles["invitaciones__card-body"]}>
            <h3 className={styles["invitaciones__card-title"]}>
              {inv.staffName ?? `Laborante #${inv.staffId}`}
            </h3>

            {inv.staffEmail && (
              <div className={styles["invitaciones__card-location"]}>
                <Users size={14} />
                <span>{inv.staffEmail}</span>
              </div>
            )}

            {inv.degreeName && (
              <div className={styles["invitaciones__card-location"]}>
                <GraduationCap size={14} />
                <span>{inv.degreeName}</span>
              </div>
            )}
          </div>

          <footer className={styles["invitaciones__card-footer"]}>
            <div className={styles["invitaciones__card-summary"]}>
              <Clock size={14} />
              <span>
                Invitada el {formatFecha(inv.sentAt)}
                {inv.respondedAt && ` · respondida el ${formatFecha(inv.respondedAt)}`}
              </span>
            </div>
          </footer>
        </article>
      ))}
    </>
  );
}
