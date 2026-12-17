"use client";

/**
 * Convocatoria en línea (pestaña «Convocatoria» de `ActivityDetail`).
 *
 * Concentra el estado del `CallForm` inline y la creación vía
 * `applicationCallsApi.create`. Misma validación que tenía el modal: `null`
 * en el multiselect significa «todas las carreras», pero una lista vacía no.
 *
 * El estado vive fuera del tab porque el tab se desmonta al cambiar de
 * pestaña: así el borrador persiste mientras el usuario navega (y el reset
 * al cambiar de actividad lo hace este hook).
 */
import { useEffect, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi } from "@/modules/application-calls/api";
import type { Activity } from "@/modules/activities/types/activity";

interface UseCallFormOptions {
  activity: Activity | null;
  /** Repite la consulta de convocatorias para reflejar la recién creada. */
  refreshCalls: () => Promise<void>;
}

export function useCallForm({ activity, refreshCalls }: UseCallFormOptions) {
  const { user } = useAuth();
  const [callOpen, setCallOpen] = useState(false);
  const [callDegrees, setCallDegrees] = useState<number[] | null>(null);
  const [callSubmitting, setCallSubmitting] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

  const activityId = activity?.id;

  // Al cambiar de actividad el panel vuelve a empezar cerrado y sin
  // selección.
  useEffect(() => {
    setCallOpen(false);
    setCallDegrees(null);
    setCallSubmitting(false);
    setCallError(null);
  }, [activityId]);

  /** Apaga el panel y limpia la selección de carreras. */
  const cancelCallForm = () => {
    setCallOpen(false);
    setCallDegrees(null);
    setCallError(null);
  };

  /** Solo el switch del CallForm; al apagarlo se descarta la selección. */
  const handleToggleCall = (checked: boolean) => {
    setCallOpen(checked);
    if (!checked) setCallDegrees(null);
  };

  /** Crea la convocatoria con las carreras seleccionadas. */
  const handleOpenCall = async () => {
    if (!activity) return;

    if (!user) {
      setCallError("Sesión requerida para abrir una convocatoria.");
      return;
    }

    if (callDegrees !== null && callDegrees.length === 0) {
      setCallError(
        "Selecciona al menos una carrera o deja «Todas las carreras» activo.",
      );
      return;
    }

    setCallSubmitting(true);
    setCallError(null);
    try {
      await applicationCallsApi.create(user, {
        activityId: String(activity.id),
        degreeIds: callDegrees ?? [],
      });
      await refreshCalls();
      cancelCallForm();
    } catch (err: unknown) {
      console.error("Error al abrir la convocatoria:", err);
      setCallError(
        err instanceof Error ? err.message : "No se pudo abrir la convocatoria.",
      );
    } finally {
      setCallSubmitting(false);
    }
  };

  return {
    callOpen,
    callDegrees,
    setCallDegrees,
    callSubmitting,
    callError,
    cancelCallForm,
    handleToggleCall,
    handleOpenCall,
  };
}

/** Resultado del hook; lo consume `ConvocatoriaTab` sin importar la función. */
export type UseCallFormResult = ReturnType<typeof useCallForm>;
