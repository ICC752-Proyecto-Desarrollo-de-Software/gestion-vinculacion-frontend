import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import { hasStatus } from "@/lib/api/errors";
import { useEffect, useState } from "react";

interface UseStaffCommentsArgs {
  staffIds: number[];
  year?: number;
  semester?: number;
}

export function useStaffComments({ staffIds, year, semester }: UseStaffCommentsArgs) {
  const { user } = useAuth();
  const [commentsByStaff, setCommentsByStaff] = useState<Map<number, string | null>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || staffIds.length === 0 || !year || !semester) {
      setCommentsByStaff(new Map());
      return;
    }

    const uniqueIds = [...new Set(staffIds)];

    let cancelled = false;
    setLoading(true);
    setError(null);

    void Promise.all(
      uniqueIds.map(async (staffId) => {
        try {
          const schedule = await studentStaffApi.getStaffAvailabilityById(user, staffId, year, semester);
          return { staffId, comment: schedule.schedule_comments ?? null };
        } catch (err: unknown) {
          if (hasStatus(err, 404)) {
            return { staffId, comment: null };
          }
          throw err;
        }
      }),
    )
      .then((items) => {
        if (cancelled) return;
        const next = new Map<number, string | null>();
        for (const item of items) {
          next.set(item.staffId, item.comment);
        }
        setCommentsByStaff(next);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Error al consultar comentarios de laborantes:", err);
        setError(
          err instanceof Error ? err.message : "No se pudo cargar los comentarios de los laborantes.",
        );
        setCommentsByStaff(new Map());
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [semester, staffIds, user, year]);

  return { commentsByStaff, loading, error };
}
