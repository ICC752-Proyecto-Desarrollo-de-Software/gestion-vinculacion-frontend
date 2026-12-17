"use client";

/**
 * Hook del directorio de laborantes para resolver el RUT del reporte.
 *
 * Es una sola petición a `GET /student-staff/` (sin filtro de estado), no una
 * por laborante. Si falla, devuelve un mapa vacío y un mensaje no bloqueante:
 * el reporte se sigue mostrando con RUT `—`.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { isAbortError } from "@/lib/api";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";

import { buildRutMap } from "../lib/reports";

export interface UseStaffDirectoryResult {
  /** Mapa `id_staff → RUT normalizado`. Vacío mientras carga o si falla. */
  ruts: ReadonlyMap<number, string>;
  /** `true` mientras el directorio está en vuelo. */
  loading: boolean;
  /** Fallo no bloqueante; `null` si no hubo error. */
  error: string | null;
  /** Repite la consulta del directorio. */
  refresh: () => Promise<void>;
}

export function useStaffDirectory(): UseStaffDirectoryResult {
  const { user } = useAuth();

  const [ruts, setRuts] = useState<ReadonlyMap<number, string>>(
    () => new Map(),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchDirectory = useCallback(async () => {
    if (!user) {
      abortRef.current?.abort();
      setRuts(new Map());
      setLoading(false);
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const staff = await studentStaffApi.getAllStaff(user);
      // `getAllStaff` no acepta signal: se descarta el resultado si la vista
      // ya cambió o se desmontó.
      if (!controller.signal.aborted) setRuts(buildRutMap(staff));
    } catch (err: unknown) {
      if (isAbortError(err) || controller.signal.aborted) return;
      console.error("Error al cargar el directorio de laborantes:", err);
      setRuts(new Map());
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los RUT de los laborantes.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchDirectory();
    return () => abortRef.current?.abort();
  }, [fetchDirectory]);

  const refresh = useCallback(async () => {
    await fetchDirectory();
  }, [fetchDirectory]);

  return { ruts, loading, error, refresh };
}
