"use client";

/**
 * Vista de «Invitaciones» para el perfil laborante.
 *
 * Compone las secciones:
 *  - «Invitaciones recibidas»: datos reales de `GET
 *    /application-call/invitations/me` (vía `useMyInvitations`), con
 *    aceptar/rechazar optimista (`PATCH /{id}` → crea/reactiva la
 *    participación en la actividad).
 *  - «Convocatorias abiertas»: datos reales de `application-calls`
 *    (`useApplicationCalls("laborante")`) con apply/cancel optimista y
 *    persistencia en `localStorage`.
 *  - «Mis actividades asignadas»: datos reales de
 *    `GET /application-call/my-activities` (vía `useActivities`, que para el
 *    rol laborante consulta ese endpoint).
 *
 * Los filtros del encabezado segmentan invitaciones, convocatorias y
 * asignaciones:
 *  - Pendientes: invitaciones por responder + convocatorias disponibles.
 *  - Postuladas: ya postulé y espero la selección del coordinador.
 *  - Asignadas: el coordinador ya me seleccionó (o hubo asignación directa).
 *
 * Las actividades ya terminadas no se muestran aquí: pertenecen a Historial.
 */

import { useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Check,
  X,
  Plus,
  ChevronRight,
} from "lucide-react";

import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import type { ApplicationCall } from "@/modules/application-calls/api";
import { useMyInvitations } from "@/modules/invitations/hooks/useMyInvitations";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import {
  formatActivityDate,
  isActivityEnded,
  isActivityFinished,
} from "@/modules/activities/lib/date";
import {
  ACTIVITY_TYPE_LABELS,
  type Activity,
} from "@/modules/activities/types/activity";
import type { Invitation, InvitationAnswer } from "../../api";
import styles from "./LaboranteInvitations.module.css";

const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

/** "18 Jun 2026 • 10:30 hrs" a partir de un ISO 8601. */
function formatFecha(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()} • ${hh}:${mm} hrs`;
}

/** Filtros disponibles para las convocatorias y asignaciones del laborante. */
type FilterType = "todas" | "pendientes" | "postuladas" | "asignadas";

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "pendientes", label: "Pendientes" },
  { id: "postuladas", label: "Postuladas" },
  { id: "asignadas", label: "Asignadas" },
];

export default function LaboranteInvitations() {
  const { calls, loading, error, refresh, apply, cancelApply } =
    useApplicationCalls("laborante");
  // Invitaciones directas del laborante (GET /application-call/invitations/me).
  const {
    invitations,
    loading: loadingInv,
    error: errorInv,
    refresh: refreshInv,
    respond,
  } = useMyInvitations();
  // Para el rol laborante, `useActivities` consulta
  // `GET /application-call/my-activities` y devuelve solo sus asignaciones.
  const {
    activities: asignadas,
    loading: loadingAsignadas,
    error: errorAsignadas,
    refresh: refreshAsignadas,
  } = useActivities();

  const [filter, setFilter] = useState<FilterType>("todas");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<number, string>>({});
  const [busyInvId, setBusyInvId] = useState<number | null>(null);
  const [invErrors, setInvErrors] = useState<Record<number, string>>({});

  // Terminadas → Historial; lo demás lo muestra la sección.
  const invitacionesVigentes = useMemo(
    () =>
      invitations.filter(
        (inv) => !isActivityEnded(inv.activity.start, inv.activity.end),
      ),
    [invitations],
  );

  const invitacionesPendientes = useMemo(
    () => invitacionesVigentes.filter((inv) => inv.status === "pendiente"),
    [invitacionesVigentes],
  );

  const abiertas = useMemo(
    () =>
      calls.filter((call) => {
        const summary = call.activitySummary;
        if (call.callStatus !== "abierta" || !summary) return false;
        // Lo que ya terminó pertenece a Historial, no a Invitaciones.
        return !isActivityEnded(summary.start, summary.end);
      }),
    [calls],
  );

  // Las asignaciones terminadas no se muestran aquí (pertenecen a Historial).
  const asignadasVigentes = useMemo(
    () => asignadas.filter((activity) => !isActivityFinished(activity)),
    [asignadas],
  );

  const assignedIds = useMemo(
    () =>
      new Set(
        asignadasVigentes
          .map((activity) => activity.id)
          .filter((id): id is string | number => id !== undefined)
          .map(String),
      ),
    [asignadasVigentes],
  );

  // Una convocatoria abierta cuya actividad ya está asignada no debe aparecer
  // como "por postular": la asignación (directa o por selección) manda.
  const abiertasSinAsignar = useMemo(
    () =>
      abiertas.filter(
        (call) =>
          !assignedIds.has(call.activityId) &&
          call.myApplicationStatus !== "seleccionada",
      ),
    [abiertas, assignedIds],
  );

  // Pendiente = abierta y disponible para postular: sin respuesta o rechazada
  // por el propio laborante (puede volver a postular mientras siga abierta).
  const pendientes = useMemo(
    () =>
      abiertasSinAsignar.filter(
        (call) =>
          call.myApplicationStatus === null ||
          call.myApplicationStatus === undefined ||
          call.myApplicationStatus === "rechazada",
      ),
    [abiertasSinAsignar],
  );

  // Postulada = el laborante ya aceptó y espera la selección del coordinador.
  const postuladas = useMemo(
    () =>
      abiertasSinAsignar.filter(
        (call) =>
          call.myApplicationStatus === "aceptada" ||
          call.myApplicationStatus === "en_espera",
      ),
    [abiertasSinAsignar],
  );

  const counts: Record<FilterType, number> = {
    todas:
      pendientes.length +
      postuladas.length +
      asignadasVigentes.length +
      invitacionesVigentes.length,
    pendientes: pendientes.length + invitacionesPendientes.length,
    postuladas: postuladas.length,
    asignadas: asignadasVigentes.length,
  };

  const invitacionesVisibles =
    filter === "pendientes" ? invitacionesPendientes : invitacionesVigentes;

  const mostrarInvitaciones = filter === "todas" || filter === "pendientes";
  const convocatoriasVisibles =
    filter === "pendientes"
      ? pendientes
      : filter === "postuladas"
        ? postuladas
        : filter === "todas"
          ? abiertasSinAsignar
          : [];

  const mostrarConvocatorias = filter !== "asignadas";
  const mostrarAsignadas = filter === "todas" || filter === "asignadas";

  const convocatoriasLabel =
    filter === "pendientes"
      ? "pendientes"
      : filter === "postuladas"
        ? "postuladas"
        : "disponibles";

  const emptyConvocatorias =
    filter === "pendientes"
      ? "No tienes convocatorias pendientes por responder."
      : filter === "postuladas"
        ? "Aún no has postulado a ninguna convocatoria abierta."
        : "No hay convocatorias abiertas por ahora. Cuando se abran nuevas convocatorias compatibles con tu perfil, aparecerán aquí.";

  const runAction = async (idCall: number, action: () => Promise<void>) => {
    setBusyId(idCall);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[idCall];
      return next;
    });
    try {
      await action();
    } catch (err: unknown) {
      setCardErrors((prev) => ({
        ...prev,
        [idCall]:
          err instanceof Error
            ? err.message
            : "No se pudo procesar la solicitud.",
      }));
    } finally {
      setBusyId(null);
    }
  };

  const runInvAction = async (
    invitationId: number,
    action: () => Promise<void>,
  ) => {
    setBusyInvId(invitationId);
    setInvErrors((prev) => {
      const next = { ...prev };
      delete next[invitationId];
      return next;
    });
    try {
      await action();
    } catch (err: unknown) {
      setInvErrors((prev) => ({
        ...prev,
        [invitationId]:
          err instanceof Error
            ? err.message
            : "No se pudo registrar tu respuesta.",
      }));
    } finally {
      setBusyInvId(null);
    }
  };

  return (
    <div className={styles.invitaciones}>
      {/* Encabezado */}
      <header className={styles["invitaciones__header"]}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>Convocatorias</h1>
        </div>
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

      {/* Sección: invitaciones directas (GET /application-call/invitations/me). */}
      {mostrarInvitaciones && (
        <section className={styles.invitaciones__section}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Invitaciones recibidas
              </h2>
              {!loadingInv && !errorInv && (
                <span
                  className={`${styles.invitaciones__badge} ${
                    invitacionesPendientes.length > 0
                      ? styles["invitaciones__badge--blue"]
                      : styles["invitaciones__badge--gray"]
                  }`}
                >
                  {invitacionesVisibles.length}{" "}
                  {filter === "pendientes" ? "pendientes" : "recibidas"}
                </span>
              )}
            </div>
            <span className={styles["invitaciones__section-meta"]}>
              Acción requerida
            </span>
          </div>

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

            {!loadingInv && !errorInv && invitacionesVisibles.length === 0 && (
              <p className={styles.invitaciones__empty}>
                {filter === "pendientes"
                  ? "No tienes invitaciones pendientes por responder."
                  : "No has recibido invitaciones directas por ahora. Cuando el coordinador te invite a una actividad, aparecerá aquí."}
              </p>
            )}

            {!loadingInv &&
              !errorInv &&
              invitacionesVisibles.map((invitation) => (
                <InvitacionRecibida
                  key={invitation.id}
                  invitation={invitation}
                  busy={busyInvId === invitation.id}
                  errorMessage={invErrors[invitation.id]}
                  onRespond={(status) =>
                    void runInvAction(invitation.id, () =>
                      respond(invitation.id, status),
                    )
                  }
                />
              ))}
          </div>
        </section>
      )}

      {/* Sección: convocatorias abiertas (datos de `application-calls`) */}
      {mostrarConvocatorias && (
        <section className={styles.invitaciones__section}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Convocatorias abiertas
              </h2>
              {!loading && !error && (
                <span
                  className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--gray"]}`}
                >
                  {convocatoriasVisibles.length} {convocatoriasLabel}
                </span>
              )}
            </div>
            <span className={styles["invitaciones__section-meta"]}>
              Postulación general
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

            {!loading && !error && convocatoriasVisibles.length === 0 && (
              <p className={styles.invitaciones__empty}>{emptyConvocatorias}</p>
            )}

            {!loading &&
              !error &&
              convocatoriasVisibles.map((call) => (
                <ConvocatoriaAbierta
                  key={call.idCall}
                  call={call}
                  busy={busyId === call.idCall}
                  errorMessage={cardErrors[call.idCall]}
                  onApply={() =>
                    void runAction(call.idCall, () =>
                      apply(call.idCall, "aceptada"),
                    )
                  }
                  onCancel={() =>
                    void runAction(call.idCall, () => cancelApply(call.idCall))
                  }
                />
              ))}
          </div>
        </section>
      )}

      {/* Sección: actividades en las que el laborante ya fue asignado. */}
      {mostrarAsignadas && (
        <section className={styles.invitaciones__section}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Mis actividades asignadas
              </h2>
              {!loadingAsignadas && !errorAsignadas && (
                <span
                  className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--success"]}`}
                >
                  {asignadasVigentes.length} asignadas
                </span>
              )}
            </div>
            <span className={styles["invitaciones__section-meta"]}>
              Confirmadas por coordinación
            </span>
          </div>

          <div className={styles.invitaciones__list}>
            {loadingAsignadas && (
              <>
                <div className={styles.invitaciones__skeleton} aria-hidden />
                <div className={styles.invitaciones__skeleton} aria-hidden />
              </>
            )}

            {!loadingAsignadas && errorAsignadas && (
              <div
                className={`${styles.invitaciones__notice} ${styles["invitaciones__notice--error"]}`}
                role="alert"
              >
                <span>{errorAsignadas}</span>
                <button
                  type="button"
                  className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--outline"]}`}
                  onClick={() => void refreshAsignadas()}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!loadingAsignadas &&
              !errorAsignadas &&
              asignadasVigentes.length === 0 && (
                <p className={styles.invitaciones__empty}>
                  Aún no tienes actividades asignadas vigentes. Cuando el
                  coordinador confirme tu participación, aparecerán aquí.
                </p>
              )}

            {!loadingAsignadas &&
              !errorAsignadas &&
              asignadasVigentes.map((activity, index) => (
                <ActividadAsignada
                  key={String(activity.id ?? index)}
                  activity={activity}
                />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Carta de una invitación directa recibida.
 *
 * Estados según `invitation.status`:
 *  - `pendiente` → botones «Aceptar»/«Rechazar» (optimistas, con error por carta).
 *  - `aceptada`/`rechazada` → badge de estado con la fecha de respuesta.
 */
function InvitacionRecibida({
  invitation,
  busy,
  errorMessage,
  onRespond,
}: {
  invitation: Invitation;
  busy: boolean;
  errorMessage?: string;
  onRespond: (status: InvitationAnswer) => void;
}) {
  const pendiente = invitation.status === "pendiente";

  return (
    <article
      className={`${styles.invitaciones__card} ${
        pendiente ? styles["invitaciones__card--accent"] : ""
      }`}
    >
      <header className={styles["invitaciones__card-header"]}>
        <div className={styles["invitaciones__card-date"]}>
          <Calendar size={14} />
          <span>{formatFecha(invitation.activity.start)}</span>
        </div>
        <span
          className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--outline-blue"]}`}
        >
          {ACTIVITY_TYPE_LABELS[invitation.activity.type]}
        </span>

        {pendiente && (
          <span
            className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--warning"]}`}
          >
            <span className={styles["invitaciones__badge-dot-warning"]} />
            Respuesta pendiente
          </span>
        )}

        {invitation.status === "aceptada" && (
          <span
            className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--success"]}`}
          >
            <span className={styles["invitaciones__badge-dot-success"]} />
            Invitación aceptada
          </span>
        )}

        {invitation.status === "rechazada" && (
          <span
            className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--gray"]}`}
          >
            Invitación rechazada
          </span>
        )}
      </header>

      <div className={styles["invitaciones__card-body"]}>
        <h3 className={styles["invitaciones__card-title"]}>
          {invitation.activityTitle ?? "Actividad"}
        </h3>
        {invitation.activityLocation && (
          <div className={styles["invitaciones__card-location"]}>
            <MapPin size={14} />
            <span>{invitation.activityLocation}</span>
          </div>
        )}
        <p className={styles["invitaciones__card-description"]}>
          Invitación directa de coordinación · enviada el{" "}
          {formatFecha(invitation.sentAt)}
          {invitation.respondedAt &&
            ` · respondida el ${formatFecha(invitation.respondedAt)}`}
        </p>
      </div>

      {pendiente && (
        <footer className={styles["invitaciones__card-footer"]}>
          <div className={styles["invitaciones__card-actions"]}>
            <button
              type="button"
              className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--primary"]}`}
              disabled={busy}
              onClick={() => onRespond("aceptada")}
            >
              <Check size={16} />
              {busy ? "Enviando…" : "Aceptar"}
            </button>
            <button
              type="button"
              className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--outline"]}`}
              disabled={busy}
              onClick={() => onRespond("rechazada")}
            >
              <X size={16} />
              Rechazar
            </button>
          </div>
          <span className={styles["invitaciones__card-summary"]}>
            Al aceptar quedarás asignado(a) a la actividad.
          </span>
        </footer>
      )}

      {errorMessage && (
        <p className={styles["invitaciones__card-error"]} role="alert">
          {errorMessage}
        </p>
      )}
    </article>
  );
}

/** Carta de una actividad en la que el laborante ya fue asignado. */
function ActividadAsignada({ activity }: { activity: Activity }) {
  return (
    <article className={styles.invitaciones__card}>
      <header className={styles["invitaciones__card-header"]}>
        <div className={styles["invitaciones__card-date"]}>
          <Calendar size={14} />
          <span>{formatActivityDate(activity.start)}</span>
        </div>
        <span
          className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--success"]}`}
        >
          <span className={styles["invitaciones__badge-dot-success"]} />
          Asignada
        </span>
      </header>

      <div className={styles["invitaciones__card-body"]}>
        <h3 className={styles["invitaciones__card-title"]}>{activity.title}</h3>
        {activity.location && (
          <div className={styles["invitaciones__card-location"]}>
            <MapPin size={14} />
            <span>{activity.location}</span>
          </div>
        )}
      </div>
    </article>
  );
}

/**
 * Carta de convocatoria abierta aplicable al perfil del laborante.
 *
 * Estados según `myApplicationStatus`:
 *  - `null`/`rechazada` → «Solicitar unirse» (reapostular mientras esté abierta).
 *  - `en_espera` → botón «Esperando confirmación» + «Cancelar solicitud».
 *  - `aceptada`/`seleccionada` → badge de postulación + «Cancelar solicitud».
 */
function ConvocatoriaAbierta({
  call,
  busy,
  errorMessage,
  onApply,
  onCancel,
}: {
  call: ApplicationCall;
  busy: boolean;
  errorMessage?: string;
  onApply: () => void;
  onCancel: () => void;
}) {
  const summary = call.activitySummary;
  if (!summary) return null;

  const status = call.myApplicationStatus ?? null;
  const enEspera = status === "en_espera";
  const aceptada = status === "aceptada" || status === "seleccionada";
  const puedePostular = !enEspera && !aceptada;

  return (
    <article className={styles.invitaciones__card}>
      <header className={styles["invitaciones__card-header"]}>
        <div className={styles["invitaciones__card-date"]}>
          <Calendar size={14} />
          <span>{formatFecha(summary.start)}</span>
        </div>

        {enEspera && (
          <span
            className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--gray"]}`}
          >
            Postulación enviada
          </span>
        )}

        {aceptada && (
          <span
            className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--success"]}`}
          >
            <span className={styles["invitaciones__badge-dot-success"]} />
            {status === "aceptada" ? "Postulada" : "Seleccionada"}
          </span>
        )}
      </header>

      <div className={styles["invitaciones__card-body"]}>
        <h3 className={styles["invitaciones__card-title"]}>{summary.title}</h3>
        {summary.location && (
          <div className={styles["invitaciones__card-location"]}>
            <MapPin size={14} />
            <span>{summary.location}</span>
          </div>
        )}
      </div>

      <footer className={styles["invitaciones__card-footer"]}>
        <div className={styles["invitaciones__card-actions"]}>
          {puedePostular && (
            <button
              type="button"
              className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--primary"]}`}
              disabled={busy}
              onClick={onApply}
            >
              <Plus size={16} />
              {busy ? "Enviando…" : "Solicitar unirse"}
            </button>
          )}

          {enEspera && (
            <button
              type="button"
              className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--pending"]}`}
              disabled
            >
              Esperando confirmación
            </button>
          )}
        </div>

        <div className={styles["invitaciones__card-links"]}>
          {(enEspera || aceptada) && (
            <button
              type="button"
              className={styles["invitaciones__btn-link-muted"]}
              disabled={busy}
              onClick={onCancel}
            >
              Cancelar solicitud
            </button>
          )}
          <button
            type="button"
            className={styles["invitaciones__btn-link"]}
          >
            Revisar bases y requisitos <ChevronRight size={16} />
          </button>
        </div>
      </footer>

      {errorMessage && (
        <p className={styles["invitaciones__card-error"]} role="alert">
          {errorMessage}
        </p>
      )}
    </article>
  );
}
