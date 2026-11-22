import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import { hasStatus } from "@/lib/api/errors";
import type { AcademicScheduleResponse } from "@/modules/student-staff/types/schedule";

/**
 * Horario académico de un laborante por ID (vista coordinador).
 *
 * Envuelve `GET /student-staff/availability/staff/{staffId}` (ya existente;
 * la usaba `useStaffComments` solo para leer el comentario).
 *
 * Un `404` **no es un fallo**: significa que el laborante aún no cargó la
 * planilla para el periodo, así que devuelve `schedule: null` y `error: null`
 * (el caller pinta su mensaje de "sin planilla").
 *
 * @example
 * const { schedule, loading, error, refresh } = useStaffAvailabilityById({
 *   staffId: staff?.id_staff ?? null,
 *   year: 2026,
 *   semester: 2,
 * });
 */
interface UseStaffAvailabilityByIdArgs {
  /** Perfil consultado; `null` desactiva la consulta. */
  staffId: number | null;
  year: number;
  semester: number;
}

export function useStaffAvailabilityById({
  staffId,
  year,
  semester,
}: UseStaffAvailabilityByIdArgs) {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState<AcademicScheduleResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cambia para reintentar (botón "Reintentar" del caller).
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user || staffId === null) {
      setSchedule(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    studentStaffApi
      .getStaffAvailabilityById(user, staffId, year, semester)
      .then((response) => {
        if (cancelled) return;
        setSchedule(response);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (hasStatus(err, 404)) {
          // Sin planilla para el periodo: vacío, no error.
          setSchedule(null);
          setError(null);
          return;
        }
        setSchedule(null);
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar el horario del laborante.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, staffId, year, semester, version]);

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  return { schedule, loading, error, refresh };
}
