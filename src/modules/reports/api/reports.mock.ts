/**
 * Implementación simulada de la API de reportes de pagos.
 *
 * Es una fábrica: no ejecuta nada al importarse. Genera los DTOs del periodo
 * solicitado y usa el mismo mapper que la implementación real, de modo que el
 * modo mock ejercita el contrato completo.
 *
 * Fixtures:
 *  - Cualquier periodo (excepto febrero): 3 laborantes con 5 actividades.
 *  - Febrero: periodo vacío para probar ese estado.
 *  - Los `id_staff` coinciden con `student-staff.mock.ts`, así el cruce de RUT
 *    funciona también sin backend.
 *
 * Errores forzables desde la consola del navegador:
 *  - `localStorage.setItem("vct.mock.reports.force-403", "true")`
 *  - `localStorage.setItem("vct.mock.reports.force-500", "true")`
 *  - `localStorage.setItem("vct.mock.reports.force-empty", "true")`
 */

import { ApiError } from "@/lib/api/errors";
import { createLogger } from "@/lib/api/logger";
import { simulateLatency } from "@/lib/api/mock";

import type {
  PaymentReportActivityDTO,
  PaymentReportItemDTO,
  PaymentReportPreviewDTO,
  LaboranteKpiDTO,
} from "./reports.dto";
import { toPaymentReport, toLaboranteKpis } from "./reports.mapper";
import type { PaymentExportType, ReportsApi } from "./reports.types";

const logger = createLogger("mock api");

const FORCE_403_KEY = "vct.mock.reports.force-403";
const FORCE_500_KEY = "vct.mock.reports.force-500";
const FORCE_EMPTY_KEY = "vct.mock.reports.force-empty";

const MONTH_ABBR = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function readFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function assertNoForcedError(): void {
  if (readFlag(FORCE_403_KEY)) {
    throw new ApiError(403, "No tienes permisos para ver este informe.");
  }
  if (readFlag(FORCE_500_KEY)) {
    throw new ApiError(500, "No se pudo cargar el informe.");
  }
}

function activity(
  id: string,
  day: number,
  month: number,
  year: number,
  type: string,
  hours: number,
  payment: number,
): PaymentReportActivityDTO {
  return {
    activity_id: id,
    activity_date: `${pad(day)}-${MONTH_ABBR[month - 1]}`,
    activity_date_raw: `${year}-${pad(month)}-${pad(day)}`,
    activity_type: type,
    duration_hours: hours,
    payment_clp: payment,
  };
}

function buildItems(
  month: number,
  year: number,
): PaymentReportItemDTO[] {
  const activityId = (suffix: string) => `mock-report-${year}-${month}-${suffix}`;

  const activitiesByStaff: Record<number, PaymentReportActivityDTO[]> = {
    1: [
      activity(activityId("a1"), 5, month, year, "charla", 2, 30000),
      activity(activityId("a2"), 18, month, year, "taller", 3.5, 17500),
    ],
    2: [activity(activityId("b1"), 12, month, year, "feria", 4, 40000)],
    3: [
      activity(activityId("c1"), 9, month, year, "charla", 1.5, 22500),
      activity(activityId("c2"), 26, month, year, "taller", 2, 30000),
    ],
  };

  return [
    {
      id_staff: 1,
      enrollment_number: "12345678-920",
      staff_name: "Camila Rojas",
      degree_name: "Ingeniería Civil Informática",
      total_activities: activitiesByStaff[1].length,
      total_hours: 5.5,
      total_payment_clp: 47500,
      activities: activitiesByStaff[1],
    },
    {
      id_staff: 2,
      enrollment_number: "19876543-210",
      staff_name: "Diego Muñoz",
      degree_name: "Contador Público Auditor",
      total_activities: activitiesByStaff[2].length,
      total_hours: 4,
      total_payment_clp: 40000,
      activities: activitiesByStaff[2],
    },
    {
      id_staff: 3,
      enrollment_number: "15432109-330",
      staff_name: "Fernanda Soto",
      degree_name: "Pedagogía en Educación Básica",
      total_activities: activitiesByStaff[3].length,
      total_hours: 3.5,
      total_payment_clp: 52500,
      activities: activitiesByStaff[3],
    },
  ];
}

function buildReportDTO(
  month: number,
  year: number,
  forceEmpty: boolean,
): PaymentReportPreviewDTO {
  const items = forceEmpty || month === 2 ? [] : buildItems(month, year);
  const totalHours = items.reduce((sum, item) => sum + item.total_hours, 0);
  const totalPaymentClp = items.reduce(
    (sum, item) => sum + item.total_payment_clp,
    0,
  );

  return {
    month,
    year,
    total_staff: items.length,
    total_hours: Math.round(totalHours * 100) / 100,
    total_payment_clp: totalPaymentClp,
    items,
  };
}

function buildExportText(
  report: PaymentReportPreviewDTO,
  exportType: PaymentExportType,
): string {
  if (exportType === "daily") {
    const rows = report.items.flatMap((item) =>
      item.activities.map((entry) =>
        [
          entry.activity_date,
          item.staff_name,
          item.enrollment_number ?? "",
          entry.activity_type,
          entry.duration_hours,
          "",
          entry.payment_clp,
        ].join(";"),
      ),
    );

    return [
      "Fecha;NOMBRE;NUMERO DE MATRICULA;Actividad;Horas Trabajadas;Valor por hora;Total",
      ...rows,
    ].join("\n");
  }

  const rows = report.items.map((item) =>
    [
      item.enrollment_number ?? "",
      item.staff_name,
      item.degree_name ?? "",
      item.total_payment_clp,
      `${report.month}/${report.year}`,
    ].join(";"),
  );

  return [
    "MATRICULA;COMETIDO;C.C;MONTO;Nº MES PAGO",
    ...rows,
  ].join("\n");
}

/**
 * Consolidado determinista de KPIs por (mes, año): la paridad del mes decide si
 * hubo actividad, así se cubren los 3 estados del delta sin aleatoriedad.
 */
function buildKpiPeriod(month: number, year: number): LaboranteKpiDTO["current"] {
  // Enero y julio sin datos → previous en zeros (delta absoluto en la UI).
  const hasActivity = month !== 1 && month !== 7;
  if (!hasActivity) {
    return { activities_attended: 0, total_hours: 0, total_payment_clp: 0 };
  }

  const base = month + (year % 10);
  const attended = (base % 7) + 2; // 2..8 actividades
  const totalHours = Math.round(attended * 4.5 * 100) / 100; // ~4,5 h c/u
  const totalPayment = attended * 18000; // $18.000 por actividad
  return {
    activities_attended: attended,
    total_hours: totalHours,
    total_payment_clp: totalPayment,
  };
}

/** Mes/año cronológicos anteriores (enero → diciembre del año previo). */
function previousMonth(month: number, year: number): { month: number; year: number } {
  return month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year };
}

export function createReportsMockApi(): ReportsApi {
  return {
    async getMyKpis(_user, month?, year?, signal?) {
      logger.debug(`GET /reports/my-kpis?month=${month}&year=${year}`);
      await simulateLatency(300);

      if (signal?.aborted) {
        throw new DOMException("Petición cancelada", "AbortError");
      }

      const now = new Date();
      const resolvedMonth = month ?? now.getMonth() + 1;
      const resolvedYear = year ?? now.getFullYear();
      const prev = previousMonth(resolvedMonth, resolvedYear);

      const dto: LaboranteKpiDTO = {
        month: resolvedMonth,
        year: resolvedYear,
        current: buildKpiPeriod(resolvedMonth, resolvedYear),
        previous: buildKpiPeriod(prev.month, prev.year),
      };
      return toLaboranteKpis(dto);
    },

    async getPaymentReport(user, month, year, { signal } = {}) {
      await user.getIdToken();
      logger.debug(`GET /reports/payments?month=${month}&year=${year}`);
      await simulateLatency(400);

      if (signal?.aborted) {
        throw new DOMException("Petición cancelada", "AbortError");
      }

      assertNoForcedError();

      return toPaymentReport(
        buildReportDTO(month, year, readFlag(FORCE_EMPTY_KEY)),
      );
    },

    async exportPaymentReport(user, month, year, exportType, { signal } = {}) {
      await user.getIdToken();
      logger.debug(
        `GET /reports/payments/export?month=${month}&year=${year}&export_type=${exportType}`,
      );
      await simulateLatency(600);

      if (signal?.aborted) {
        throw new DOMException("Petición cancelada", "AbortError");
      }

      assertNoForcedError();

      const report = buildReportDTO(month, year, false);
      const text = buildExportText(report, exportType);

      return {
        blob: new Blob([`\uFEFF${text}`], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        filename: `planilla_${exportType}_${year}_${pad(month)}.xlsx`,
      };
    },
  };
}
