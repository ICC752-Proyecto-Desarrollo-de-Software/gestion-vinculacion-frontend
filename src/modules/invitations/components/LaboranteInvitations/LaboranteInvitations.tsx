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
 *
 * `GET /application-call/my-activities` (vía `useActivities`) se consulta
 * solo para excluir del listado de convocatorias las actividades que ya
 * están asignadas al laborante.
 *
 * Los filtros del encabezado segmentan por sección:
 *  - Todas: invitaciones recibidas + convocatorias abiertas.
 *  - Invitaciones: solo las invitaciones directas.
 *  - Convocatorias: solo las convocatorias abiertas.
 *
 * TODO: filtros por estado dentro de cada lista (sección «Invitaciones»:
 * pendientes/aceptadas/rechazadas vía `InvitationStatus`; sección
 * «Convocatorias»: disponibles/en espera/rechazadas vía `myApplicationStatus`).
 *
 * Las actividades ya terminadas no se muestran aquí: pertenecen a Historial.
 */

import { useMemo, useState } from "react";

import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import CallCard from "@/modules/application-calls/components/CallCard/CallCard";
import CallDetailSheet from "@/modules/application-calls/components/CallDetailSheet/CallDetailSheet";
import { useMyInvitations } from "@/modules/invitations/hooks/useMyInvitations";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import {
  isActivityEnded,
  isActivityFinished,
} from "@/modules/activities/lib/date";
import type { InvitationAnswer } from "../../api";
import styles from "./LaboranteInvitations.module.css";
import shared from "@/styles/shared.module.css";
import InvitationCard from "../InvitationCard/InvitationCard";
import InvitationDetailSheet from "../InvitationDetailSheet/InvitationDetailSheet";

/** Filtros de sección de la vista laborante. */
type FilterType = "todas" | "invitaciones" | "convocatorias";

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "invitaciones", label: "Invitaciones" },
  { id: "convocatorias", label: "Convocatorias" },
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
  // `GET /application-call/my-activities` y devuelve solo sus asignaciones
  // (se usan para filtrar las convocatorias ya asignadas).
  const { activities: asignadas } = useActivities();

  const [filter, setFilter] = useState<FilterType>("todas");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<number, string>>({});
  const [busyInvId, setBusyInvId] = useState<number | null>(null);
  const [invErrors, setInvErrors] = useState<Record<number, string>>({});
  // Invitación abierta en el sheet de detalle (`null` = cerrado).
  const [detailInvId, setDetailInvId] = useState<number | null>(null);
  // Convocatoria abierta en su sheet de detalle (`null` = cerrado).
  const [detailCallId, setDetailCallId] = useState<number | null>(null);

  // Terminadas → Historial; lo demás lo muestra la sección.
  const invitacionesVigentes = useMemo(
    () =>
      invitations.filter(
        (inv) => !isActivityEnded(inv.activity.start, inv.activity.end),
      ),
    [invitations],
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

  // TODO: filtros por estado dentro de cada lista (sección «Invitaciones»:
  // pendientes/aceptadas/rechazadas; sección «Convocatorias»: disponibles /
  // en espera / rechazadas). Acá se agregarían los `useMemo` de subconjunto
  // (antes: `pendientes`/`postuladas`) y sus chips junto a los de sección.

  const counts: Record<FilterType, number> = {
    todas: invitacionesVigentes.length + abiertasSinAsignar.length,
    invitaciones: invitacionesVigentes.length,
    convocatorias: abiertasSinAsignar.length,
  };

  const mostrarInvitaciones =
    filter === "todas" || filter === "invitaciones";
  const mostrarConvocatorias =
    filter === "todas" || filter === "convocatorias";

  const emptyConvocatorias =
    "No hay convocatorias abiertas por ahora. Cuando se abran nuevas convocatorias compatibles con tu perfil, aparecerán aquí.";

  /**
   * Solicita/cancela una postulación con la misma optimista de siempre.
   * Devuelve `true` solo si el backend aceptó: el sheet de detalle se cierra
   * en ese caso y se queda abierto mostrando el error si falla.
   */
  const runAction = async (
    idCall: number,
    action: () => Promise<void>,
  ): Promise<boolean> => {
    setBusyId(idCall);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[idCall];
      return next;
    });
    try {
      await action();
      return true;
    } catch (err: unknown) {
      setCardErrors((prev) => ({
        ...prev,
        [idCall]:
          err instanceof Error
            ? err.message
            : "No se pudo procesar la solicitud.",
      }));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  /** Postula desde el sheet y lo cierra solo si la solicitud fue válida. */
  const applyFromSheet = () => {
    if (detailCallId === null) return;
    const id = detailCallId;
    void runAction(id, () => apply(id, "aceptada")).then((ok) => {
      if (ok) setDetailCallId(null);
    });
  };

  /** Cancela la postulación desde el sheet; cierra solo con éxito. */
  const cancelFromSheet = () => {
    if (detailCallId === null) return;
    const id = detailCallId;
    void runAction(id, () => cancelApply(id)).then((ok) => {
      if (ok) setDetailCallId(null);
    });
  };

  /**
   * Responde a una invitación (aceptar/rechazar) con la misma optimista de
   * siempre. Devuelve `true` solo si el backend aceptó: el sheet de detalle
   * se cierra en ese caso y se queda abierto mostrando el error si falla.
   */
  const runInvAction = async (
    invitationId: number,
    action: () => Promise<void>,
  ): Promise<boolean> => {
    setBusyInvId(invitationId);
    setInvErrors((prev) => {
      const next = { ...prev };
      delete next[invitationId];
      return next;
    });
    try {
      await action();
      return true;
    } catch (err: unknown) {
      setInvErrors((prev) => ({
        ...prev,
        [invitationId]:
          err instanceof Error
            ? err.message
            : "No se pudo registrar tu respuesta.",
      }));
      return false;
    } finally {
      setBusyInvId(null);
    }
  };

  /** Responde desde el sheet y lo cierra solo si la respuesta fue válida. */
  const respondFromSheet = (status: InvitationAnswer) => {
    if (detailInvId === null) return;
    const id = detailInvId;
    void runInvAction(id, () => respond(id, status)).then((ok) => {
      if (ok) setDetailInvId(null);
    });
  };

  return (
    <div className={`${styles.invitaciones}`}>
      {/* Encabezado */}
      <header className={styles["invitaciones__header"]}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>Convocatorias e Invitaciones</h1>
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
        <section className={`${shared.card}  ${styles.invitaciones__section}`}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Invitaciones recibidas
              </h2>
              {!loadingInv && !errorInv && (
                <div className={`${shared["info-chip"]}${invitacionesVigentes.length === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}>
                  <span className={shared["info-chip__count"]}>
                    {invitacionesVigentes.length}
                  </span>
                  <span>Recibidas</span>
                </div>
              )}
            </div>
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
                  className={`${shared["btn-primary"]}`}
                  onClick={() => void refreshInv()}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!loadingInv && !errorInv && invitacionesVigentes.length === 0 && (
              <p className={styles.invitaciones__empty}>
                No has recibido invitaciones directas por ahora. Cuando el
                coordinador te invite a una actividad, aparecerá aquí.
              </p>
            )}

            {!loadingInv &&
              !errorInv &&
              invitacionesVigentes.map((invitation) => (
                <InvitationCard
                  key={invitation.id}
                  invitation={invitation}
                  busy={busyInvId === invitation.id}
                  errorMessage={invErrors[invitation.id]}
                  onRespond={(status) =>
                    void runInvAction(invitation.id, () =>
                      respond(invitation.id, status),
                    )
                  }
                  onDetailsClick={setDetailInvId}
                />
              ))}
          </div>
        </section>
      )}

      {/* Sección: convocatorias abiertas (datos de `application-calls`) */}
      {mostrarConvocatorias && (
        <section className={`${shared.card}  ${styles.invitaciones__section}`}>
          <div className={styles["invitaciones__section-header"]}>
            <div className={styles["invitaciones__section-title-group"]}>
              <h2 className={styles["invitaciones__section-title"]}>
                Convocatorias abiertas
              </h2>
              {!loading && !error && (
                <div className={`${shared["info-chip"]}${abiertasSinAsignar.length === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}>
                  <span className={shared["info-chip__count"]}>
                    {abiertasSinAsignar.length}
                  </span>
                  <span>Disponibles</span>
                </div>
              )}
            </div>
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

            {!loading && !error && abiertasSinAsignar.length === 0 && (
              <p className={styles.invitaciones__empty}>{emptyConvocatorias}</p>
            )}

            {!loading &&
              !error &&
              abiertasSinAsignar.map((call) => (
                <CallCard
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
                  onDetailsClick={setDetailCallId}
                />
              ))}
          </div>
        </section>
      )}

      {/* Sheet de detalle de la invitación (fuera del área de scroll). */}
      <InvitationDetailSheet
        invitation={
          detailInvId === null
            ? null
            : (invitations.find((inv) => inv.id === detailInvId) ?? null)
        }
        onClose={() => setDetailInvId(null)}
        busy={busyInvId !== null && busyInvId === detailInvId}
        errorMessage={
          detailInvId !== null ? invErrors[detailInvId] : undefined
        }
        onRespond={respondFromSheet}
      />

      {/* Sheet de detalle de la convocatoria (fuera del área de scroll). */}
      <CallDetailSheet
        call={
          detailCallId === null
            ? null
            : (calls.find((inv) => inv.idCall === detailCallId) ?? null)
        }
        onClose={() => setDetailCallId(null)}
        busy={busyId !== null && busyId === detailCallId}
        errorMessage={
          detailCallId !== null ? cardErrors[detailCallId] : undefined
        }
        onApply={applyFromSheet}
        onCancel={cancelFromSheet}
      />
    </div>
  );
}
