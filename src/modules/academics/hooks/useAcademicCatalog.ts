"use client";

/**
 * Catálogo académico compartido (`GET /academic/faculties` + `GET /academic/degrees`).
 *
 * Es la única implementación de la carga del catálogo: la consumen el
 * onboarding (`paso-2`), el selector de carreras de convocatorias
 * (`DegreeMultiselect`) y el formulario de nueva actividad
 * (`InviteLaborantes` y `CallForm`).
 *
 * La caché vive a nivel de módulo (una por pestaña/sesión): el catálogo es
 * referencia estática, así que solo se pide una vez y el resto de los
 * consumidores lo leen de inmediato. `reload()` fuerza la recarga (botón
 * «Reintentar») y reemplaza la caché.
 */

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { academicApi, type Degree, type Faculty } from "@/modules/academics/api";
import { useCallback, useEffect, useState } from "react";

/** Facultades y carreras del catálogo. */
export interface AcademicCatalog {
  faculties: Faculty[];
  degrees: Degree[];
}

/** Caché por sesión: `null` mientras nadie pidió el catálogo. */
let catalogCache: AcademicCatalog | null = null;

/** Petición en curso, para que dos consumidores no disparen dos `GET`. */
let catalogInflight: Promise<AcademicCatalog> | null = null;

function fetchCatalog(user: Parameters<typeof academicApi.listFaculties>[0]): Promise<AcademicCatalog> {
  if (catalogCache) return Promise.resolve(catalogCache);
  if (!catalogInflight) {
    catalogInflight = Promise.all([
      academicApi.listFaculties(user),
      academicApi.listDegrees(user),
    ])
      .then(([faculties, degrees]) => {
        catalogCache = { faculties, degrees };
        return catalogCache;
      })
      .finally(() => {
        catalogInflight = null;
      });
  }
  return catalogInflight;
}

export function useAcademicCatalog() {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<AcademicCatalog | null>(catalogCache);
  const [loading, setLoading] = useState(catalogCache === null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) {
      setCatalog(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      setCatalog(await fetchCatalog(user));
    } catch (err: unknown) {
      console.error("Error al cargar catálogo académico:", err);
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar las facultades y carreras.",
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return {
    faculties: catalog?.faculties ?? [],
    degrees: catalog?.degrees ?? [],
    loading,
    error,
    reload,
  };
}
