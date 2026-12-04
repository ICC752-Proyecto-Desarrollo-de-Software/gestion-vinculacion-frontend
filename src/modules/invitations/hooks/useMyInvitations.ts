"use client";

/**
 * Hook de datos de invitaciones directas (capa de dominio).
 *
 * `useMyInvitations` consulta `GET /application-call/invitations/me` (las
 * invitaciones del laborante autenticado) y expone `respond` para aceptar o
 * rechazar (`PATCH /{id}`), que actualiza el estado de forma optimista y
 * refresca la lista; si el backend falla, revierte y propaga el error para
 * que la UI lo muestre.
 *
 * Sin sesión no consulta nada (útil en pantallas compartidas entre roles).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { invitationsApi } from "../api";
import type { Invitation, InvitationAnswer } from "../api";

type UseMyInvitationsResult = {
  /** Invitaciones del laborante autenticado (vacío sin sesión). */
  invitations: Invitation[];
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores. */
  error: string | null;
  /** Repite `GET /me`. */
  refresh: () => Promise<void>;
  /** Responde a una invitación de forma optimista. Propaga errores. */
  respond: (invitationId: number, status: InvitationAnswer) => Promise<void>;
};

export function useMyInvitations(): UseMyInvitationsResult {
  const { user } = useAuth();

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Espejo de `invitations` para leer el estado anterior dentro de `respond`
  // sin cerrar sobre un valor desactualizado.
  const invitationsRef = useRef(invitations);
  useEffect(() => {
    invitationsRef.current = invitations;
  }, [invitations]);

  const abortRef = useRef<AbortController | null>(null);

  const fetchMine = useCallback(async () => {
    if (!user) {
      setInvitations([]);
      setLoading(false);
      setError(null);
      return;
    }

    // Cancela la consulta anterior (p. ej. al desmontar o re-consultar).
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await invitationsApi.listMine(user, controller.signal);
      if (!controller.signal.aborted) setInvitations(data);
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar invitaciones:", err);
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar tus invitaciones.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchMine();
    return () => abortRef.current?.abort();
  }, [fetchMine]);

  const refresh = useCallback(async () => {
    await fetchMine();
  }, [fetchMine]);

  const respond = useCallback(
    async (invitationId: number, status: InvitationAnswer): Promise<void> => {
      if (!user) throw new Error("Sesión requerida para responder una invitación.");

      const previous = invitationsRef.current.find((inv) => inv.id === invitationId);

      // Optimista: la invitación cambia de estado al instante.
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === invitationId
            ? { ...inv, status, respondedAt: new Date().toISOString() }
            : inv,
        ),
      );

      try {
        await invitationsApi.respond(user, invitationId, status);
        // Sincroniza con la respuesta real del backend (ids/fechas del servidor).
        await fetchMine();
      } catch (err: unknown) {
        // Revertir el optimismo: el backend no aceptó la respuesta.
        if (previous) {
          setInvitations((prev) =>
            prev.map((inv) => (inv.id === invitationId ? previous : inv)),
          );
        }
        throw err;
      }
    },
    [user, fetchMine],
  );

  return { invitations, loading, error, refresh, respond };
}
