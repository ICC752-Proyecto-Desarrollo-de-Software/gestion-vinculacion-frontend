import { useAuth } from "@/modules/auth/providers/auth-provider";
import { academicApi, type Degree, type Faculty } from "@/modules/academics/api";
import { useCallback, useEffect, useState } from "react";

export function useAcademicCatalog() {
  const { user } = useAuth();
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [degrees, setDegrees] = useState<Degree[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) {
      setFaculties([]);
      setDegrees([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [facultyList, degreeList] = await Promise.all([
        academicApi.listFaculties(user),
        academicApi.listDegrees(user),
      ]);
      setFaculties(facultyList);
      setDegrees(degreeList);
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

  return { faculties, degrees, loading, error, reload };
}
