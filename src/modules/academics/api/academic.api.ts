/**
 * Implementación real (HTTP) de la API del catálogo académico.
 *
 * Usa `request` de `@/lib/api`, que adjunta el ID token igual que el resto
 * del backend (los endpoints no lo exigen, pero se envía por consistencia).
 */

import { request } from "@/lib/api/http";
import type { AcademicApi } from "./academic.types";
import type { Degree, Faculty } from "./academic.types";

export const academicHttpApi: AcademicApi = {
  async listFaculties(user) {
    return await request<Faculty[]>("/academic/faculties", {
      user,
      fallbackMessage: "No se pudieron cargar las facultades",
    });
  },

  async listDegrees(user) {
    return await request<Degree[]>("/academic/degrees", {
      user,
      fallbackMessage: "No se pudieron cargar las carreras",
    });
  },
};
