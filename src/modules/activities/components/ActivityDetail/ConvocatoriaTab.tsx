"use client";

/**
 * Pestaña «Convocatoria» (solo coordinador): muestra la convocatoria
 * existente (`CallDetailActions`) o el `CallForm` inline para abrir una.
 *
 * El estado del formulario vive en `useCallForm` (orquestador): el tab se
 * desmonta al cambiar de pestaña y así el borrador persiste mientras el
 * usuario navega. Los errores de creación/convocatoria se pintan aquí; el
 * error de eliminar la actividad (`actionError`) se pinta en el contenedor
 * de pestañas para que se vea en cualquier pestaña.
 */
import { Megaphone } from "lucide-react";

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
}

export default function ConvocatoriaTab({
  call,
  callsError,
  callForm,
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

  return (
    <section
      id="panel-convocatoria"
      role="tabpanel"
      aria-labelledby="tab-convocatoria"
      className={styles.section}
    >
      {callsError && <p className={styles.description}>{callsError}</p>}

      <div className={styles["convocatoria-actions"]}>
        {call && <CallDetailActions call={call} />}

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
