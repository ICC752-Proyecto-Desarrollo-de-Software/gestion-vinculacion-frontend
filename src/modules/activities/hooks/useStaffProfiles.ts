"use client";

/**
 * Perfiles de laborantes aprobados, para mostrar nombre y apellido junto al
 * correo en la lista de asistentes de `ActivityDetail`.
 *
 * Solo el coordinador los necesita (la lista se pinta igual para el
 * laborante, pero sin perfiles solo se ve el correo — mismo resultado que
 * antes, cuando el fetch estaba en un effect del componente).
 *
 * `getAllStaff` no acepta signal: se descarta el resultado si el componente
 * cambia de rol/sesión mientras vuela (flag `cancelled`).
 */
import { useEffect, useState } from "react";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";

export function useStaffProfiles(isCoordinator: boolean) {
  const { user } = useAuth();
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileResponse[]>([]);

  useEffect(() => {
    if (!isCoordinator || !user) {
      setStaffProfiles([]);
      return;
    }

    let cancelled = false;
    void studentStaffApi
      .getAllStaff(user, ["aprobado"])
      .then((profiles) => {
        if (!cancelled) setStaffProfiles(profiles);
      })
      .catch(() => {
        if (!cancelled) setStaffProfiles([]);
      });

    return () => {
      cancelled = true;
    };
  }, [isCoordinator, user]);

  return staffProfiles;
}
