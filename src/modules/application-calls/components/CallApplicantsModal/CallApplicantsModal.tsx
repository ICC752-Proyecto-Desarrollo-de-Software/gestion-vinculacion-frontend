"use client";

import { useEffect, useId, useRef, useState, useCallback } from "react";
import {
  Calendar,
  Clock,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Users,
} from "lucide-react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi } from "../../api";
import type { ApplicationCall, CallApplicant } from "../../api/application-calls.types";
import styles from "./CallApplicantsModal.module.css";
import shared from "@/styles/shared.module.css";

export interface CallApplicantsModalProps {
  open: boolean;
  onClose: () => void;
  call: ApplicationCall | null;
  activityTitle?: string;
  activityDate?: string;
  /** Tras una mutación individual (T2/T3): refresca el listado del padre. */
  onChanged?: () => void;
  onConfirmedSelection?: () => void;
}

const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

function formatHoraFecha(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const dia = date.getDate();
  const mes = MESES[date.getMonth()];
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${dia} ${mes}, ${hh}:${mm} hrs`;
}

export default function CallApplicantsModal({
  open,
  onClose,
  call,
  activityTitle,
  activityDate,
  onChanged,
  onConfirmedSelection,
}: CallApplicantsModalProps) {
  const { user } = useAuth();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [applicants, setApplicants] = useState<CallApplicant[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  /** Postulación con una mutación individual en vuelo (deshabilita solo esa fila). */
  const [busyApplicationId, setBusyApplicationId] = useState<number | null>(null);

  // Control nativo de <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Carga de postulaciones al abrir el modal
  const fetchApplicants = useCallback(async () => {
    if (!user || !call) return;
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const data = await applicationCallsApi.listApplications(user, call.idCall);
      setApplicants(data);
      // Preseleccionar los que ya tengan estado 'seleccionada'
      const preselected = new Set(
        data
          .filter((a) => a.status === "seleccionada")
          .map((a) => a.idApplication),
      );
      setSelectedIds(preselected);
    } catch (err: unknown) {
      console.error("Error al cargar postulaciones:", err);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las postulaciones.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, call]);

  useEffect(() => {
    if (open && call) {
      void fetchApplicants();
    } else {
      setApplicants([]);
      setSelectedIds(new Set());
      setError(null);
      setActionError(null);
      setBusyApplicationId(null);
    }
  }, [open, call, fetchApplicants]);

  if (!call) return null;

  const isClosed = call.callStatus === "cerrada";

  const toggleSelect = (idApplication: number) => {
    if (isClosed) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(idApplication)) {
        next.delete(idApplication);
      } else {
        next.add(idApplication);
      }
      return next;
    });
  };

  const handleConfirmSelection = async () => {
    if (!user || isClosed || submitting) return;

    setActionError(null);
    setSubmitting(true);
    try {
      await applicationCallsApi.confirmSelection(
        user,
        call.idCall,
        Array.from(selectedIds),
      );
      onConfirmedSelection?.();
      onClose();
    } catch (err: unknown) {
      console.error("Error al confirmar selección:", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al confirmar la selección.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Mutación individual (T2/T3): cambia el estado de una postulación con el
   * PATCH `/applications/{application_id}` — nunca el PATCH masivo (en una
   * convocatoria cerrada responde 409). Tras el éxito refresca la lista y
   * notifica al padre para que recargue los conteos.
   */
  const handleUpdateStatus = async (
    idApplication: number,
    status: "aceptada" | "rechazada" | "seleccionada",
  ) => {
    if (!user || busyApplicationId !== null) return;

    setActionError(null);
    setBusyApplicationId(idApplication);
    try {
      await applicationCallsApi.updateApplicationStatus(
        user,
        call.idCall,
        idApplication,
        status,
      );
      await fetchApplicants();
      onChanged?.();
    } catch (err: unknown) {
      console.error("Error al actualizar la postulación:", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la postulación.",
      );
    } finally {
      setBusyApplicationId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.dialog__inner}>
        {/* Header */}
        <header className={styles.dialog__header}>
          <div className={styles["dialog__header-info"]}>
            <div className={styles["dialog__title-row"]}>
              <h2 id={titleId} className={styles.dialog__title}>
                Postulaciones de la Convocatoria
              </h2>
              <span
                className={`${styles["call-badge"]} ${
                  isClosed
                    ? styles["call-badge--cerrada"]
                    : styles["call-badge--abierta"]
                }`}
              >
                {isClosed ? "Convocatoria Cerrada" : "Convocatoria Abierta"}
              </span>
            </div>
            <p className={styles.dialog__subtitle}>
              Actividad: <strong>{activityTitle ?? "Sin título"}</strong>
              {activityDate && ` • ${activityDate}`}
            </p>
          </div>
          <button
            type="button"
            className={styles.dialog__close}
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            ×
          </button>
        </header>

        {/* Stats bar */}
        <div className={styles.dialog__stats}>
          <span className={styles["stat-pill"]}>
            Total: {applicants.length}
          </span>
          <span
            className={`${styles["stat-pill"]} ${styles["stat-pill--active"]}`}
          >
            Aceptadas: {call.counts.aceptada}
          </span>
          <span
            className={`${styles["stat-pill"]} ${styles["stat-pill--success"]}`}
          >
            Seleccionadas: {call.counts.seleccionada}
          </span>
          <span
            className={`${styles["stat-pill"]} ${styles["stat-pill--warning"]}`}
          >
            En lista de espera: {call.counts.en_espera}
          </span>
          {call.counts.rechazada > 0 && (
            <span className={styles["stat-pill"]}>
              Rechazadas: {call.counts.rechazada}
            </span>
          )}
        </div>

        {/* Body */}
        <div className={styles.dialog__body}>
          {isClosed ? (
            <div
              className={`${styles.dialog__notice} ${styles["dialog__notice--info"]}`}
            >
              <CheckCircle2 size={18} />
              <span>
                Esta convocatoria ya fue cerrada y su selección está confirmada.
                Los laborantes en lista de espera pueden añadirse a la selección
                desde cada fila.
              </span>
            </div>
          ) : (
            <div
              className={`${styles.dialog__notice} ${styles["dialog__notice--info"]}`}
            >
              <Clock size={18} />
              <span>
                Las postulaciones se muestran ordenadas por orden cronológico de
                llegada. Marca los laborantes que deseas seleccionar para la
                actividad. Aprobar postulantes no cierra la convocatoria; para
                cerrarla usa «Cerrar convocatoria» en la tarjeta o «Confirmar
                selección y cerrar» en este modal.
              </span>
            </div>
          )}

          {actionError && (
            <div
              className={`${styles.dialog__notice} ${styles["dialog__notice--error"]}`}
              role="alert"
            >
              <AlertCircle size={18} />
              <span>{actionError}</span>
            </div>
          )}

          {loading && (
            <div className={styles["applicants-list"]}>
              <div className={styles.skeleton} aria-hidden />
              <div className={styles.skeleton} aria-hidden />
              <div className={styles.skeleton} aria-hidden />
            </div>
          )}

          {!loading && error && (
            <div
              className={`${styles.dialog__notice} ${styles["dialog__notice--error"]}`}
              role="alert"
            >
              <AlertCircle size={18} />
              <span>{error}</span>
              <button
                type="button"
                className={`${styles.btn} ${styles["btn--secondary"]}`}
                onClick={() => void fetchApplicants()}
                style={{ marginLeft: "auto" }}
              >
                Reintentar
              </button>
            </div>
          )}

          {!loading && !error && applicants.length === 0 && (
            <div className={styles["empty-state"]}>
              <Users size={32} style={{ marginBottom: "0.5rem", opacity: 0.5 }} />
              <p>Aún no hay postulaciones registradas en esta convocatoria.</p>
            </div>
          )}

          {!loading && !error && applicants.length > 0 && (
            <div className={styles["applicants-list"]}>
              {applicants.map((app, index) => {
                const isSelected = selectedIds.has(app.idApplication);
                const isRejected = app.status === "rechazada";
                const canSelect = !isClosed && !isRejected;
                const isBusy = busyApplicationId === app.idApplication;
                // Acciones por fila (T2/T3). `seleccionada` no tiene transición
                // de salida; `en_espera` solo se promueve en convocatorias cerradas.
                const canPromote = isClosed && app.status === "en_espera";
                const canApprove = !isClosed && app.status === "aceptada";
                const canReject = !isClosed && app.status === "aceptada";
                const canRestore = !isClosed && app.status === "rechazada";
                const hasAction =
                  canPromote || canApprove || canReject || canRestore;
                const dimmed = !canSelect && !hasAction;

                return (
                  <article
                    key={app.idApplication}
                    className={`${styles["applicant-card"]} ${
                      isSelected ? styles["applicant-card--selected"] : ""
                    } ${dimmed ? styles["applicant-card--disabled"] : ""}`}
                  >
                    {/* Order badge */}
                    <div
                      className={`${styles["applicant-order"]} ${
                        index === 0 ? styles["applicant-order--first"] : ""
                      }`}
                      title={`Orden de llegada: #${index + 1}`}
                    >
                      #{index + 1}
                    </div>

                    {/* Checkbox (celda vacía en convocatorias cerradas) */}
                    <div className={styles["applicant-check"]}>
                      {!isClosed && (
                        <input
                          type="checkbox"
                          className={styles["applicant-checkbox"]}
                          checked={isSelected}
                          disabled={!canSelect || submitting || isBusy}
                          onChange={() => toggleSelect(app.idApplication)}
                          aria-label={`Seleccionar a ${app.staffName}`}
                        />
                      )}
                    </div>

                    {/* Main info */}
                    <div className={styles["applicant-main"]}>
                      <h4 className={styles["applicant-name"]}>
                        {app.staffName}
                      </h4>
                      <div className={styles["applicant-meta"]}>
                        <span className={styles["applicant-email"]}>
                          {app.staffEmail}
                        </span>
                        {app.degreeName && (
                          <span className={styles["applicant-degree"]}>
                            <GraduationCap size={14} />
                            {app.degreeName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Date/Time */}
                    <div className={styles["applicant-date"]}>
                      <Calendar size={13} />
                      <span>{formatHoraFecha(app.respondedAt)}</span>
                    </div>

                    {/* Status badge */}
                    <div className={styles["applicant-status"]}>
                      <span
                        className={`${styles["status-badge"]} ${
                          styles[`status-badge--${app.status}`]
                        }`}
                      >
                        {app.status === "aceptada" && "Postuló (Aceptada)"}
                        {app.status === "seleccionada" && "Seleccionado/a"}
                        {app.status === "en_espera" && "En lista de espera"}
                        {app.status === "rechazada" && "Rechazada"}
                      </span>
                    </div>

                    {/* Acciones individuales (T2/T3) */}
                    <div className={styles["applicant-actions"]}>
                      {canPromote && (
                        <button
                          type="button"
                          className={`${shared["btn-primary"]}`}
                          disabled={isBusy || loading}
                          onClick={() =>
                            void handleUpdateStatus(app.idApplication, "seleccionada")
                          }
                        >
                          {isBusy ? "Añadiendo..." : "Añadir a la convocatoria"}
                        </button>
                      )}
                      {canApprove && (
                        <button
                          type="button"
                          className={`${shared["btn-primary"]}`}
                          disabled={isBusy || loading}
                          onClick={() =>
                            void handleUpdateStatus(app.idApplication, "seleccionada")
                          }
                        >
                          {isBusy ? "Aprobando..." : "Aprobar postulación"}
                        </button>
                      )}
                      {canReject && (
                        <button
                          type="button"
                          className={`${shared["btn-danger"]}`}
                          disabled={isBusy || loading}
                          onClick={() =>
                            void handleUpdateStatus(app.idApplication, "rechazada")
                          }
                        >
                          {isBusy ? "Retirando..." : "Retirar postulación"}
                        </button>
                      )}
                      {canRestore && (
                        <button
                          type="button"
                          className={`${shared["btn-primary"]}`}
                          disabled={isBusy || loading}
                          onClick={() =>
                            void handleUpdateStatus(app.idApplication, "aceptada")
                          }
                        >
                          {isBusy ? "Restaurando..." : "Restaurar"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className={styles.dialog__footer}>
          <div className={styles["dialog__footer-summary"]}>
            {!isClosed ? (
              <span>
                <strong>{selectedIds.size}</strong> postulante(s) seleccionado(s)
              </span>
            ) : (
              <span>
                Convocatoria cerrada (
                <strong>{call.counts.seleccionada}</strong> seleccionados,{" "}
                <strong>{call.counts.en_espera}</strong> en lista de espera)
              </span>
            )}
          </div>

          <div className={styles["dialog__footer-actions"]}>
            <button
              type="button"
              className={`${shared["btn-secondary"]}`}
              onClick={onClose}
              disabled={submitting}
            >
              Cerrar
            </button>
            {!isClosed && (
              <button
                type="button"
                className={`${shared["btn-primary"]}`}
                onClick={() => void handleConfirmSelection()}
                disabled={submitting || loading}
              >
                {submitting ? "Confirmando..." : "Confirmar selección y cerrar"}
              </button>
            )}
          </div>
        </footer>
      </div>
    </dialog>
  );
}
