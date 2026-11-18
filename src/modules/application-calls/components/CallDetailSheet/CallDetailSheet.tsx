"use client";

/**
 * Side sheet con el detalle de una convocatoria abierta (vista laborante).
 *
 * Equivalente a `InvitationDetailSheet` para las convocatorias:
 *  - **Sin fetch**: los datos llegan del objeto `ApplicationCall` que la lista
 *    ya trae (con `activitySummary` completado), así que no hay skeleton, 404
 *    ni estado de error de carga.
 *  - **Sin asistentes**, sin acciones de coordinación y sin link a Google
 *    Calendar: el footer expone «Postular» / «Cancelar»
 *    según el estado de mi postulación.
 *
 * El sheet se cierra solo cuando la solicitud tiene éxito; si el backend
 * falla, queda abierto y muestra el error en el footer. El estado lo maneja
 * el padre (`LaboranteInvitations`) con la misma acción optimista que la
 * tarjeta, así card y sheet nunca muestran cosas distintas.
 */
import {
  CalendarIcon,
  GraduationCap,
  Info,
  MapPin,
  Megaphone,
  Plus,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { formatActivityDate } from "@/modules/activities/lib/date";
import { formatPayment } from "@/modules/activities/lib/payment";
import type { ApplicationCall, MyApplicationStatus } from "../../api";
import { totalApplications } from "../../api";
import styles from "./CallDetailSheet.module.css";
import shared from "@/styles/shared.module.css";

interface CallDetailSheetProps {
  /** Convocatoria abierta; `null` cierra el panel. */
  call: ApplicationCall | null;
  onClose: () => void;
  /** Solicitud en vuelo (misma bandera que usa la tarjeta). */
  busy?: boolean;
  /** Error de la última solicitud; se pinta en el footer. */
  errorMessage?: string;
  onApply: () => void;
  onCancel: () => void;
}

/** Etiqueta de mi estado de postulación. */
const APPLICATION_LABEL: Record<Exclude<MyApplicationStatus, null>, string> = {
  en_espera: "En espera de revisión",
  aceptada: "Postulación aceptada",
  seleccionada: "Seleccionada",
  rechazada: "Postulación rechazada",
};

export default function CallDetailSheet({
  call,
  onClose,
  busy = false,
  errorMessage,
  onApply,
  onCancel,
}: CallDetailSheetProps) {
  const summary = call?.activitySummary;
  const status = call?.myApplicationStatus ?? null;
  const enEspera = status === "en_espera";
  const aceptada = status === "aceptada" || status === "seleccionada";
  const postulacionViva = enEspera || aceptada;
  const puedePostular = !postulacionViva;

  return (
    <SideSheet
      open={call !== null}
      onClose={onClose}
      focusKey={call ? String(call.idCall) : undefined}
      footer={
        call ? (
          <div className={styles.footer}>
            {errorMessage && (
              <p className={styles.footer__error} role="alert">
                {errorMessage}
              </p>
            )}

            <div className={styles.footer__actions}>
              {puedePostular && (
                <button
                  type="button"
                  className={shared["btn-primary"]}
                  disabled={busy}
                  onClick={onApply}
                >
                  <Plus size={16} aria-hidden="true" />
                  {busy ? "Enviando…" : "Postular"}
                </button>
              )}

              {enEspera && (
                <button
                  type="button"
                  className={styles.footer__pending}
                  disabled
                >
                  Esperando confirmación
                </button>
              )}

              {postulacionViva && (
                <button
                  type="button"
                  className={shared["btn-danger"]}
                  disabled={busy}
                  onClick={onCancel}
                >
                  <X size={16} aria-hidden="true" />
                  Cancelar
                </button>
              )}
            </div>

            {puedePostular && (
              <span className={styles.footer__note}>
                Tu postulación quedará en espera de revisión del coordinador.
              </span>
            )}
          </div>
        ) : undefined
      }
    >
      {call && (
        <div className={styles.detail}>
          <header className={styles.header}>
            <h1 className={styles.title}>
              {summary?.title ?? "Convocatoria"}
            </h1>

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <UserRound size={18} aria-hidden="true" />
                Mi postulación
              </span>
              <span
                className={`${styles.tag} ${
                  status === null
                    ? styles["tag--none"]
                    : status === "en_espera"
                      ? styles["tag--wait"]
                      : status === "rechazada"
                        ? styles["tag--rejected"]
                        : styles["tag--accepted"]
                }`}
              >
                {status === null ? "Sin postular" : APPLICATION_LABEL[status]}
              </span>
            </div>

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <Megaphone size={18} aria-hidden="true" />
                Abierta el
              </span>
              <span className={styles.tag}>
                {formatActivityDate(call.callCreatedAt)}
              </span>
            </div>

            {summary && (
              <>
                <div className={styles["detail__row"]}>
                  <span className={styles["detail__label"]}>
                    <CalendarIcon size={18} aria-hidden="true" />
                    Horario inicio
                  </span>
                  <span className={styles.tag}>
                    {formatActivityDate(summary.start)}
                  </span>
                </div>

                <div className={styles["detail__row"]}>
                  <span className={styles["detail__label"]}>
                    <CalendarIcon size={18} aria-hidden="true" />
                    Horario término
                  </span>
                  <span className={styles.tag}>
                    {formatActivityDate(summary.end)}
                  </span>
                </div>

                {summary.location && (
                  <div className={styles["detail__row"]}>
                    <span className={styles["detail__label"]}>
                      <MapPin size={18} aria-hidden="true" />
                      Ubicación
                    </span>
                    <span className={styles.tag}>{summary.location}</span>
                  </div>
                )}

                {typeof summary.activityHourlyPayment === "number" && (
                  <div className={styles["detail__row"]}>
                    <span className={styles["detail__label"]}>
                      <Wallet size={18} aria-hidden="true" />
                      Pago por hora
                    </span>
                    <span className={styles.tag}>
                      {formatPayment(summary.activityHourlyPayment)}
                    </span>
                  </div>
                )}
              </>
            )}

            <div className={styles["detail__row"]}>
              <span className={styles["detail__label"]}>
                <GraduationCap size={18} aria-hidden="true" />
                Carreras destinatarias
              </span>
              <span className={styles.tag}>
                {call.degreeIds.length === 0
                  ? "Abierta a todas las carreras"
                  : `${call.degreeIds.length} carrera(s) habilitada(s)`}
              </span>
            </div>
          </header>

          <section className={styles.section}>
            <h2 className={styles["section__title"]}>Convocatoria</h2>
            {status && (
              <p className={`${styles.meta} ${styles["meta--muted"]}`}>
                {APPLICATION_LABEL[status]}
              </p>
            )}
          </section>
        </div>
      )}
    </SideSheet>
  );
}
