"use client";

/**
 * Hook de datos de convocatorias (capa de dominio).
 *
 * El `scope` decide qué endpoint se consulta:
 *  - `"coordinador"` → `GET /application-call/` (listado completo con counts);
 *    expone `byActivity` (`activity_id → convocatoria`) para el detalle del
 *    calendario.
 *  - `"laborante"` → `GET /application-call/available` (lista aplicable al
 *    perfil; `my_status` inline y `activitySummary` compuesto con
 *    `GET /activities/`) y fusiona cada estado con lo persistido en
 *    `localStorage` (ver `lib/call-responses.storage.ts`).
 *  - `null` → inactivo (no consulta nada; útil en pantallas compartidas entre
 *    roles, p. ej. el calendario cuando la sesión aún no es coordinadora).
 *  - sin argumento → se deriva del rol de la sesión.
 *
 * `apply`/`cancelApply` actualizan el estado de forma optimista y persisten la
 * respuesta en `localStorage`; si el backend falla, revierten y propagan el
 * error para que la UI lo muestre. Nunca re-envían el POST para "verificar"
 * (eso reordenaría la lista de espera; ver README del módulo).
 *
 * @example (coordinador, calendario)
 * const { byActivity, refresh } = useApplicationCalls("coordinador");
 *
 * @example (laborante, /convocatorias)
 * const { calls, apply, cancelApply } = useApplicationCalls("laborante");
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { applicationCallsApi } from "../api";
import { callResponsesStorage, resolveMyStatus } from "../lib/call-responses.storage";
import type { ApplicationCall, ApplyStatus } from "../api/application-calls.types";

export type ApplicationCallsScope = "coordinador" | "laborante";

type UseApplicationCallsResult = {
  /** Convocatorias del scope consultado (vacío si no hay sesión/scope). */
  calls: ApplicationCall[];
  /** Índice `activity_id → convocatoria` (una convocatoria por actividad). */
  byActivity: Map<string, ApplicationCall>;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite la consulta del scope actual. */
  refresh: () => Promise<void>;
  /** Registra (o cambia) mi respuesta de forma optimista. Propaga errores. */
  apply: (idCall: number, status: ApplyStatus) => Promise<void>;
  /** Cancela mi postulación = `apply(..., "rechazada")`. */
  cancelApply: (idCall: number) => Promise<void>;
};

export function useApplicationCalls(
  scope?: ApplicationCallsScope | null,
): UseApplicationCallsResult {
  const { user, session } = useAuth();
  const resolvedScope: ApplicationCallsScope | null =
    scope !== undefined ? scope : (session?.role ?? null);

  const [calls, setCalls] = useState<ApplicationCall[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Espejo de `calls` para leer el estado anterior dentro de `apply` sin
  // cerrar sobre un valor desactualizado.
  const callsRef = useRef(calls);
  useEffect(() => {
    callsRef.current = calls;
  }, [calls]);

  const abortRef = useRef<AbortController | null>(null);

  const fetchCalls = useCallback(async () => {
    if (!user || !resolvedScope) {
      setCalls([]);
      setLoading(false);
      setError(null);
      return;
    }

    // Cancela la consulta anterior (p. ej. al cambiar de scope o desmontar).
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data =
        resolvedScope === "coordinador"
          ? await applicationCallsApi.listAll(user, controller.signal)
          : await applicationCallsApi.listAvailable(user, controller.signal);

      if (controller.signal.aborted) return;

      const merged =
        resolvedScope === "laborante"
          ? data.map((call) => ({ ...call, myApplicationStatus: resolveMyStatus(call) }))
          : data;

      setCalls(merged);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar convocatorias:", err);
      const msg =
        err instanceof Error ? err.message : "No se pudieron cargar las convocatorias.";
      setError(msg);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user, resolvedScope]);

  useEffect(() => {
    void fetchCalls();
    return () => abortRef.current?.abort();
  }, [fetchCalls]);

  const refresh = useCallback(async () => {
    await fetchCalls();
  }, [fetchCalls]);

  const apply = useCallback(
    async (idCall: number, status: ApplyStatus): Promise<void> => {
      if (!user) throw new Error("Sesión requerida para responder una convocatoria.");

      const previous =
        callsRef.current.find((call) => call.idCall === idCall)?.myApplicationStatus ?? null;

      // Optimista: la carta cambia de estado al instante.
      setCalls((prev) =>
        prev.map((call) =>
          call.idCall === idCall ? { ...call, myApplicationStatus: status } : call,
        ),
      );
      callResponsesStorage.set(idCall, status);

      try {
        await applicationCallsApi.apply(user, idCall, status);
      } catch (err: unknown) {
        // Revertir el optimismo: el backend no aceptó la respuesta.
        setCalls((prev) =>
          prev.map((call) =>
            call.idCall === idCall ? { ...call, myApplicationStatus: previous } : call,
          ),
        );
        if (previous === "aceptada" || previous === "rechazada") {
          callResponsesStorage.set(idCall, previous);
        } else {
          callResponsesStorage.remove(idCall);
        }
        throw err;
      }
    },
    [user],
  );

  const cancelApply = useCallback(
    (idCall: number) => apply(idCall, "rechazada"),
    [apply],
  );

  const byActivity = useMemo(
    () => new Map(calls.map((call) => [call.activityId, call])),
    [calls],
  );

  return { calls, byActivity, loading, error, refresh, apply, cancelApply };
}
