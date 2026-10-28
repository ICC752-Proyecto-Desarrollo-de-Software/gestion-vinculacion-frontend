"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Users,
  GraduationCap,
  Clock,
  Sparkles,
} from "lucide-react";


import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { totalApplications } from "@/modules/application-calls/api/application-calls.mapper";
import type { Activity } from "@/modules/activities/types/activity";
import CallApplicantsModal from "@/modules/application-calls/components/CallApplicantsModal/CallApplicantsModal";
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
  const { events: activities } = useActivities();

  const [filter, setFilter] = useState<FilterType>("todas");
  // Se guarda solo el id: el objeto se deriva de `calls` en cada render, de modo
  // que un `refresh()` del hook llega al modal actualizado (sin snapshot).
  const [activeCallId, setActiveCallId] = useState<number | null>(null);
  const activeCall = useMemo(
    () => calls.find((c) => c.idCall === activeCallId) ?? null,
    [calls, activeCallId],
  );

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
          <h1 className={styles.invitaciones__title}>Invitaciones y Convocatorias</h1>
          <p className={styles.invitaciones__subtitle}>
            Supervisa las convocatorias de actividades, revisa los postulantes en
            orden de llegada y confirma la selección de laborantes para cada evento.
          </p>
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

      {/* Sección 1: Invitaciones directas (Placeholder de sprint posterior) */}
      <section className={styles.invitaciones__section}>
        <div className={styles["invitaciones__section-header"]}>
          <div className={styles["invitaciones__section-title-group"]}>
            <h2 className={styles["invitaciones__section-title"]}>
              Invitaciones directas a laborantes
            </h2>
            <span
              className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--outline-blue"]}`}
            >
              <Sparkles size={13} />
              Próximamente
            </span>
          </div>
          <span className={styles["invitaciones__section-meta"]}>
            Asignación directa
          </span>
        </div>

        <div className={styles["invitaciones__placeholder-box"]}>
          <h3 className={styles["invitaciones__placeholder-title"]}>
            Gestión de invitaciones puntuales
          </h3>
          <p className={styles["invitaciones__placeholder-desc"]}>
            Esta sección permitirá invitar de forma personalizada a laborantes
            específicos a actividades institucionales. Esta funcionalidad se
            habilitará en una próxima etapa. Por ahora, gestiona las convocatorias
            abiertas y confirma a los postulantes en la sección inferior.
          </p>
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
