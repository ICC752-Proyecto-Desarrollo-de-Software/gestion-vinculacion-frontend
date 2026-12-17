"use client";

/**
 * Pestaña «Convocatoria» (solo coordinador): muestra la convocatoria
 * existente (`CallDetailActions` + acciones de gestión) o el `CallForm`
 * inline para abrir una.
 *
 * Con convocatoria existente expone:
 *  - «Gestionar postulantes» / «Ver postulantes» → abre el panel en una
 *    hoja apilada sobre el detalle (`useCallApplicantsSheet`, mismo
 *    contenido que el modal de «Convocatorias e Invitaciones»).
 *  - «Cerrar convocatoria» (solo abierta) → `useCloseCall` (confirmación
 *    incluida) en el orquestador.
 *
 * El estado del formulario vive en `useCallForm` (orquestador): el tab se
 * desmonta al cambiar de pestaña y así el borrador persiste mientras el
 * usuario navega. Los errores de creación/convocatoria se pintan aquí; el
 * error de eliminar la actividad (`actionError`) se pinta en el contenedor
 * de pestañas para que se vea en cualquier pestaña.
 */
import { Megaphone, Users } from "lucide-react";

import CallDetailActions from "@/modules/application-calls/components/CallDetailActions/CallDetailActions";
import { CallForm } from "@/modules/application-calls/components/CallForm/CallForm";
import type { ApplicationCall } from "@/modules/application-calls/api/application-calls.types";
import type { UseCallFormResult } from "@/modules/activities/hooks/useCallForm";
import shared from "@/styles/shared.module.css";
import styles from "./ActivityDetail.module.css";

interface ConvocatoriaTabProps {
  /** Convocatoria existente de la actividad; `null` si aún no tiene. */
  call: ApplicationCall | null;
  /** Fallo al listar convocatorias; `null` sin error. */
  callsError: string | null;
  callForm: UseCallFormResult;
  /** Abre la gestión de postulaciones en una hoja apilada. */
  onOpenApplicants: () => void;
  /** Cierra la convocatoria (con confirmación); solo con `call` abierta. */
  onCloseCall: () => void;
  /** `true` mientras se envía el cierre. */
  closingCall: boolean;
  /** Error del cierre; `null` sin error. */
  closeCallError: string | null;
}

export default function ConvocatoriaTab({
  call,
  callsError,
  callForm,
  onOpenApplicants,
  onCloseCall,
  closingCall,
  closeCallError,
}: ConvocatoriaTabProps) {
  const {
    callOpen,
    callDegrees,
    setCallDegrees,
    callSubmitting,
    callError,
    cancelCallForm,
    handleToggleCall,
    handleOpenCall,
  } = callForm;

  const isCallOpen = call?.callStatus === "abierta";

  return (
    <section
      id="panel-convocatoria"
      role="tabpanel"
      aria-labelledby="tab-convocatoria"
      className={styles.section}
    >
      {callsError && <p className={styles.description}>{callsError}</p>}

      <div className={styles["convocatoria-actions"]}>
        {call && (
          <>
            <CallDetailActions call={call} />

            {/* Gestión de la convocatoria existente: el mismo contenido que
                los modales de «Convocatorias e Invitaciones», en una hoja
                apilada sobre el detalle. */}
            <div className={styles["call-manage"]}>
              <button
                type="button"
                className={shared["btn-primary"]}
                onClick={onOpenApplicants}
              >
                <Users size={16} aria-hidden="true" />
                {isCallOpen ? "Gestionar postulantes" : "Ver postulantes"}
              </button>

              {isCallOpen && (
                <button
                  type="button"
                  className={shared["btn-danger"]}
                  onClick={onCloseCall}
                  disabled={closingCall}
                  aria-label="Cerrar convocatoria de la actividad"
                >
                  {closingCall ? "Cerrando…" : "Cerrar convocatoria"}
                </button>
              )}
            </div>

            {closeCallError && (
              <p className={styles["action-error"]} role="alert">
                {closeCallError}
              </p>
            )}
          </>
        )}

        {!call && (
          <div className={styles["call-panel"]}>
            <CallForm
              open={callOpen}
              value={callDegrees}
              onToggleOpen={handleToggleCall}
              onChange={setCallDegrees}
            />

            {callOpen && (
              <div className={styles["call-panel__actions"]}>
                <button
                  type="button"
                  className={shared["btn-primary"]}
                  onClick={() => void handleOpenCall()}
                  disabled={callSubmitting}
                >
                  <Megaphone size={16} aria-hidden="true" />
                  {callSubmitting ? "Abriendo…" : "Abrir convocatoria"}
                </button>
                <button
                  type="button"
                  className={shared["btn-secondary"]}
                  onClick={cancelCallForm}
                  disabled={callSubmitting}
                >
                  Cancelar
                </button>
              </div>
            )}

            {callError && (
              <p className={styles["action-error"]} role="alert">
                {callError}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
