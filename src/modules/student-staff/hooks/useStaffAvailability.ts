import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import { useEffect, useState } from "react";

interface UseStaffAvailabilityArgs {
  laborantes: StaffProfileResponse[];
  startDateTime?: string;
  endDateTime?: string;
}

export function useStaffAvailability({ laborantes, startDateTime, endDateTime }: UseStaffAvailabilityArgs) {
  const { user } = useAuth();
  const [busyStaffIds, setBusyStaffIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !startDateTime || !endDateTime) {
      setBusyStaffIds(new Set());
      return;
    }

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      setBusyStaffIds(new Set());
      return;
    }

    const staffIds = laborantes
      .map((staff) => staff.id_staff)
      .filter((id): id is number => typeof id === "number");

    if (staffIds.length === 0) {
      setBusyStaffIds(new Set());
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void studentStaffApi
      .checkStaffAvailability(user, {
        start_datetime: startDateTime,
        end_datetime: endDateTime,
        staff_ids: staffIds,
      })
      .then((response) => {
        if (cancelled) return;
        const nextBusy = new Set<number>();
        for (const result of response.results) {
          // El backend devuelve `is_busy` (no `busy`).
          if (result.is_busy && typeof result.id_staff === "number") {
            nextBusy.add(result.id_staff);
          }
        }
        setBusyStaffIds(nextBusy);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Error al consultar disponibilidad:", err);
        setError(
          err instanceof Error ? err.message : "No se pudo verificar la ocupación de los laborantes.",
        );
        setBusyStaffIds(new Set());
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [endDateTime, laborantes, startDateTime, user]);

  return { busyStaffIds, loading, error };
}
