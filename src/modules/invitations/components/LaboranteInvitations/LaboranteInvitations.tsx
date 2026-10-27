"use client";

/**
 * Vista de «Invitaciones» para el perfil laborante.
 *
 * Compone dos secciones:
 *  - «Invitaciones recibidas»: placeholder estático; la entidad de invitación
 *    directa (coordinador → laborante) es dominio de otro sprint.
 *  - «Convocatorias abiertas»: datos reales de `application-calls`
 *    (`useApplicationCalls("laborante")`) con apply/cancel optimista y
 *    persistencia en `localStorage`.
 *
 * Los filtros del encabezado y los botones «Ver detalles…»/«Revisar bases…»
 * son estáticos a propósito (sin handler): funcionalidad de sprints posteriores.
 */

import { useState } from "react";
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

export default function LaboranteInvitations() {
  const { calls, loading, error, refresh, apply, cancelApply } =
    useApplicationCalls("laborante");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<number, string>>({});

  const abiertas = calls.filter(
    (call) => call.callStatus === "abierta" && !!call.activitySummary,
  );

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

  return (
    <div className={styles.invitaciones}>
      {/* Encabezado */}
      <header className={styles["invitaciones__header"]}>
        <div className={styles["invitaciones__header-text"]}>
          <h1 className={styles.invitaciones__title}>Invitaciones</h1>
          <p className={styles.invitaciones__subtitle}>
            Gestiona las solicitudes de participación para laborantías y
            convocatorias escolares abiertas en los campus UFRO.
          </p>
        </div>
        {/* Filtros visuales por ahora; la lógica llega en un sprint posterior. */}
        <div className={styles.invitaciones__filters}>
          <button
            type="button"
            className={`${styles.invitaciones__filter} ${styles["invitaciones__filter--active"]}`}
          >
            Todas (3)
          </button>
          <button type="button" className={styles.invitaciones__filter}>
            Pendientes (1)
          </button>
          <button type="button" className={styles.invitaciones__filter}>
            Postuladas (2)
          </button>
        </div>
      </header>

      {/* Sección: Invitaciones recibidas (placeholder: entidad de otro sprint) */}
      <section className={styles.invitaciones__section}>
        <div className={styles["invitaciones__section-header"]}>
          <div className={styles["invitaciones__section-title-group"]}>
            <h2 className={styles["invitaciones__section-title"]}>
              Invitaciones recibidas
            </h2>
            <span
              className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--blue"]}`}
            >
              1 nueva
            </span>
          </div>
          <span className={styles["invitaciones__section-meta"]}>
            Acción requerida
          </span>
        </div>

        <div className={styles.invitaciones__list}>
          <article
            className={`${styles.invitaciones__card} ${styles["invitaciones__card--accent"]}`}
          >
            <header className={styles["invitaciones__card-header"]}>
              <div className={styles["invitaciones__card-date"]}>
                <Calendar size={14} />
                <span>18 Jun 2026 • 10:30 hrs</span>
              </div>
              <span
                className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--outline-blue"]}`}
              >
                Laborantía Práctica
              </span>
              <span
                className={`${styles.invitaciones__badge} ${styles["invitaciones__badge--warning"]}`}
              >
                <span className={styles["invitaciones__badge-dot-warning"]} />
                Respuesta pendiente
              </span>
            </header>

            <div className={styles["invitaciones__card-body"]}>
              <h3 className={styles["invitaciones__card-title"]}>
                Laborantía de Química y Biología Molecular (Sesión 2)
              </h3>
              <div className={styles["invitaciones__card-location"]}>
                <MapPin size={14} />
                <span>
                  Laboratorio de Bioquímica UFRO - Campus Andrés Bello •
                  Edificio C, Lab 204
                </span>
              </div>
              <p className={styles["invitaciones__card-description"]}>
                Convocatoria formal extendida por la Dirección de Vinculación
                con el Medio para delegaciones escolares.
              </p>
            </div>

            <footer className={styles["invitaciones__card-footer"]}>
              <div className={styles["invitaciones__card-actions"]}>
                <button
                  type="button"
                  className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--primary"]}`}
                >
                  <Check size={16} />
                  Aceptar
                </button>
                <button
                  type="button"
                  className={`${styles.invitaciones__btn} ${styles["invitaciones__btn--outline"]}`}
                >
                  <X size={16} />
                  Rechazar
                </button>
              </div>
              <button
                type="button"
                className={styles["invitaciones__btn-link"]}
              >
                Ver detalles del programa <ChevronRight size={16} />
              </button>
            </footer>
          </article>
        </div>
      </section>

      {/* Sección: Convocatorias abiertas (datos de `application-calls`) */}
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
                {abiertas.length} disponibles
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

          {!loading && !error && abiertas.length === 0 && (
            <p className={styles.invitaciones__empty}>
              No hay convocatorias abiertas por ahora. Cuando se abran nuevas
              convocatorias compatibles con tu perfil, aparecerán aquí.
            </p>
          )}

          {!loading &&
            !error &&
            abiertas.map((call) => (
              <ConvocatoriaAbierta
                key={call.idCall}
                call={call}
                busy={busyId === call.idCall}
                errorMessage={cardErrors[call.idCall]}
                onApply={() =>
                  void runAction(call.idCall, () => apply(call.idCall, "aceptada"))
                }
                onCancel={() =>
                  void runAction(call.idCall, () => cancelApply(call.idCall))
                }
              />
            ))}
        </div>
      </section>
    </div>
  );
}

/**
 * Carta de convocatoria abierta aplicable al perfil del laborante.
 *
 * Estados según `myApplicationStatus`:
 *  - `null`/`rechazada` → «Solicitar unirse» (reapostular mientras esté abierta).
 *  - `en_espera` → botón «Esperando confirmación» + «Cancelar solicitud».
 *  - `aceptada`/`seleccionada` → badge de éxito + «Cancelar solicitud».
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
            {status === "aceptada" ? "Aceptada" : "Seleccionada"}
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
