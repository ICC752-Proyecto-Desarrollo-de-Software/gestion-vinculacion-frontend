"use client";

/**
 * Abre el perfil de un laborante en una hoja apilada sobre la actual
 * (p. ej. sobre el detalle de una actividad), con «Volver» en la cabecera.
 *
 * El `push` vive en `SheetStackProvider` (ui) y el nodo apilado es el
 * `LaboranteSheet` de este módulo: así `activities` solo importa este hook y
 * no conoce el componente. Con `depth = 0` (fuera de una pila) el sheet se
 * comporta igual que siempre.
 *
 * No hace fetch: el caller ya tiene el perfil completo
 * (`StaffProfileResponse`, vía `useStaffProfiles` o `getAllStaff`).
 */
import { useCallback } from "react";

import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import LaboranteSheet from "@/modules/student-staff/components/LaboranteSheet/LaboranteSheet";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";

export function useStaffProfileSheet() {
  const { push, pop } = useSheetStack();

  const openStaffProfile = useCallback(
    (profile: StaffProfileResponse | null) => {
      if (!profile) return;

      const key = `staff-profile:${profile.id_staff ?? profile.user_email}`;
      push({
        key,
        node: <LaboranteSheet staff={profile} onClose={() => pop(key)} />,
      });
    },
    [push, pop],
  );

  return { openStaffProfile };
}
