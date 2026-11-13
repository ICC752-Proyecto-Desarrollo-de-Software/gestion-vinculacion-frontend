/**
 * Implementación real (HTTP) de la API de reportería.
 *
 * `GET /reports/my-kpis` resuelve todo el cálculo en el backend (asistencia
 * confirmada, mes en Santiago, canceladas excluidas), así que el cliente solo
 * renderiza el contrato `current` + `previous`.
 */

import type { User } from "firebase/auth";
import { request } from "@/lib/api/http";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/api/errors";
import type { LaboranteKpiDTO } from "./reports.dto";
import { toLaboranteKpis } from "./reports.mapper";
import type { ReportsApi } from "./reports.types";

export const reportsHttpApi: ReportsApi = {
  async getMyKpis(user: User, month?: number, year?: number, signal?: AbortSignal) {
    const dto = await request<LaboranteKpiDTO>("/reports/my-kpis", {
      user,
      query: { month, year },
      signal,
      errorMessages: {
        403: "Acceso denegado: se requiere un perfil de laborante aprobado.",
        401: SESSION_EXPIRED_MESSAGE,
      },
      fallbackMessage: "No se pudieron cargar tus KPIs",
    });
    return toLaboranteKpis(dto);
  },
};
