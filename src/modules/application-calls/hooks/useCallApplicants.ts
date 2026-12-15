"use client";

/**
 * Estado y acciones del panel de postulaciones de una convocatoria.
 *
 * Concentra la carga (`listApplications`), la selección múltiple para
 * «Confirmar selección y cerrar» (`confirmSelection`) y las mutaciones
 * individuales por fila (`updateApplicationStatus`, T2/T3), de modo que las
 * dos presentaciones —el modal `CallApplicantsModal` («Convocatorias e
 * Invitaciones») y la sheet `CallApplicantsSheet` (pestaña «Convocatoria»
 * de `ActivityDetail`)— compartan exactamente el mismo comportamiento.
 *
 * `counts` se deriva del listado ya cargado (`countsFromApplicants`), así
 * los pills se actualizan al instante tras cada mutación sin esperar al
 * refresh del padre; hasta el primer fetch exitoso usa `call.counts`.
 */
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi, countsFromApplicants } from "../api";
import type {
  ApplicationCall,
  CallApplicant,
  CallCounts,
} from "../api/application-calls.types";

interface UseCallApplicantsOptions {
  /** Convocatoria gestionada; `null` = sin panel (resetea el estado). */
  call: ApplicationCall | null;
  /** `true` mientras el panel está visible (modal abierto / sheet apilada). */
  open: boolean;
  /** Tras una mutación individual: refresca el listado del padre. */
  onChanged?: () => void;
  /** Tras confirmar la selección (antes de cerrar el panel). */
  onConfirmedSelection?: () => void;
  /** Cierra el panel; solo se invoca tras una confirmación exitosa. */
  onClose: () => void;
}

export interface UseCallApplicantsResult {
  applicants: CallApplicant[];
  /** `true` mientras carga el listado de postulaciones. */
  loading: boolean;
  /** `true` mientras se envía «Confirmar selección y cerrar». */
  submitting: boolean;
  /** Fallo al cargar el listado. */
  error: string | null;
  /** Fallo de una mutación (confirmar / actualizar estado). */
  actionError: string | null;
  /** Postulaciones marcadas en el checkbox (solo convocatoria abierta). */
  selectedIds: Set<number>;
  /** Postulación con una mutación individual en vuelo (deshabilita esa fila). */
  busyApplicationId: number | null;
  isClosed: boolean;
  /** Conteos por estado: del listado tras el fetch, `call.counts` antes. */
  counts: CallCounts;
  /** Recarga el listado de postulaciones (también usado por «Reintentar»). */
  fetchApplicants: () => Promise<void>;
  toggleSelect: (idApplication: number) => void;
  handleConfirmSelection: () => Promise<void>;
  handleUpdateStatus: (
    idApplication: number,
    status: "aceptada" | "rechazada" | "seleccionada",
  ) => Promise<void>;
}

const EMPTY_COUNTS: CallCounts = {
  aceptada: 0,
  rechazada: 0,
  seleccionada: 0,
  en_espera: 0,
};

export function useCallApplicants({
  call,
  open,
  onChanged,
  onConfirmedSelection,
  onClose,
}: UseCallApplicantsOptions): UseCallApplicantsResult {
  const { user } = useAuth();

  const [applicants, setApplicants] = useState<CallApplicant[]>([]);
  /** `true` tras un fetch exitoso: cambia la fuente de `counts`. */
  const [fetched, setFetched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  /** Postulación con una mutación individual en vuelo (deshabilita solo esa fila). */
  const [busyApplicationId, setBusyApplicationId] = useState<number | null>(null);

  // Carga de postulaciones al abrir el panel
  const fetchApplicants = useCallback(async () => {
    if (!user || !call) return;
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const data = await applicationCallsApi.listApplications(user, call.idCall);
      setApplicants(data);
      setFetched(true);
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
      setFetched(false);
      setSelectedIds(new Set());
      setError(null);
      setActionError(null);
      setBusyApplicationId(null);
    }
  }, [open, call, fetchApplicants]);

  const isClosed = call?.callStatus === "cerrada";

  const counts = useMemo<CallCounts>(
    () => (fetched ? countsFromApplicants(applicants) : (call?.counts ?? EMPTY_COUNTS)),
    [fetched, applicants, call],
  );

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
    if (!user || !call || isClosed || submitting) return;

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
    if (!user || !call || busyApplicationId !== null) return;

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

  return {
    applicants,
    loading,
    submitting,
    error,
    actionError,
    selectedIds,
    busyApplicationId,
    isClosed,
    counts,
    fetchApplicants,
    toggleSelect,
    handleConfirmSelection,
    handleUpdateStatus,
  };
}
