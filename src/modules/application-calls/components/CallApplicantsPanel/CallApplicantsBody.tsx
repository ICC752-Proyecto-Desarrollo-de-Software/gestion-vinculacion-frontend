"use client";

/**
 * Lista de postulaciones del panel (avisos, skeleton, error+reintentar,
 * vacío y filas con acciones T2/T3).
 *
 * Pieza compartida por `CallApplicantsModal` y `CallApplicantsSheet`: el
 * scroll lo aporta el shell (`.dialog__body` del modal / `SideSheet`).
 */
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
} from "lucide-react";

import shared from "@/styles/shared.module.css";
import type { UseCallApplicantsResult } from "../../hooks/useCallApplicants";
import styles from "./CallApplicantsPanel.module.css";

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

export interface CallApplicantsBodyProps {
  state: UseCallApplicantsResult;
}

export default function CallApplicantsBody({ state }: CallApplicantsBodyProps) {
  const {
    isClosed,
    applicants,
    loading,
    error,
    actionError,
    selectedIds,
    busyApplicationId,
    submitting,
    fetchApplicants,
    toggleSelect,
    handleUpdateStatus,
  } = state;

  return (
    <div className={styles.body}>
      {isClosed ? (
        <div className={`${styles.notice} ${styles["notice--info"]}`}>
          <CheckCircle2 size={18} />
          <span>
            Esta convocatoria ya fue cerrada y su selección está confirmada.
            Los laborantes en lista de espera pueden añadirse a la selección
            desde cada fila.
          </span>
        </div>
      ) : (
        <div className={`${styles.notice} ${styles["notice--info"]}`}>
          <Clock size={18} />
          <span>
            Las postulaciones se muestran ordenadas por orden cronológico de
            llegada. Marca los laborantes que deseas seleccionar para la
            actividad. Aprobar postulantes no cierra la convocatoria; para
            cerrarla usa «Cerrar convocatoria» o «Confirmar selección y
            cerrar».
          </span>
        </div>
      )}

      {actionError && (
        <div
          className={`${styles.notice} ${styles["notice--error"]}`}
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
          className={`${styles.notice} ${styles["notice--error"]}`}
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

                {/* Main info: columna vertical (nombre, correo, carrera,
                    fecha, estado). */}
                <div className={styles["applicant-main"]}>
                  <h4 className={styles["applicant-name"]}>
                    {app.staffName}
                  </h4>
                  <span className={styles["applicant-email"]}>
                    {app.staffEmail}
                  </span>
                  {app.degreeName && (
                    <span className={styles["applicant-degree"]}>
                      {app.degreeName}
                    </span>
                  )}
                  <span className={styles["applicant-date"]}>
                    <Calendar size={13} />
                    <span>{formatHoraFecha(app.respondedAt)}</span>
                  </span>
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

                {/* Acciones individuales (T2/T3): columna vertical a la
                    derecha de la tarjeta. */}
                <div className={styles["applicant-actions"]}>
                  {canPromote && (
                    <button
                      type="button"
                      className={shared["btn-primary"]}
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
                      className={shared["btn-primary"]}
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
                      className={shared["btn-danger"]}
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
                      className={shared["btn-primary"]}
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
  );
}
