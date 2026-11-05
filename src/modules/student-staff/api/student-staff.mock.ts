/**
 * Implementación simulada de la API de `student-staff`.
 *
 * No realiza peticiones reales. El ID token de Firebase sí se obtiene de verdad,
 * para que el flujo de login con Firebase se pruebe de punta a punta.
 *
 * Es una fábrica: no ejecuta nada al importarse.
 */

import { ApiError } from "@/lib/api/errors";
import { simulateLatency } from "@/lib/api/mock";

import type { StudentStaffApi } from "./student-staff.types";
import { createLogger } from "@/lib/api/logger";
import { MOCK_DEGREES } from "@/modules/academics/api/academic.mock";
import type { StaffProfileResponse } from "../types/student-profile";
import type { AcademicScheduleResponse } from "../types/schedule";

const logger = createLogger("mock api");

export function createStudentStaffMockApi(): StudentStaffApi {
  /**
   * Perfiles simulados: listado del coordinador + los creados en esta sesión.
   *
   * Es el estado del "backend" mock: `getMyStaffProfile` lo lee, así que tras
   * `createStaffProfile` la consulta `/student-staff/me` devuelve "aprobado"
   * (igual que el backend real tras la aprobación) y el onboarding deja pasar
   * al dashboard sin pasar por `/status`.
   */
  const staffStore: StaffProfileResponse[] = [
    {
      id_staff: 10,
      user_email: "pendiente.uno@ufromail.cl",
      user_name: "Pendiente",
      user_lastname: "Uno",
      status: "pendiente",
      rut: "20.000.001-0",
      degree: null,
    },
    {
      id_staff: 11,
      user_email: "pendiente.dos@ufromail.cl",
      user_name: "Pendiente",
      user_lastname: "Dos",
      status: "pendiente",
      rut: "20.000.002-8",
      degree: null,
    },
  ];

  /** Ids para los perfiles creados en modo mock (los semillas usan 10 y 11). */
  let nextId = 100;

  /**
   * Horario subido en esta sesión, por clave `${staffId}:${year}:${semester}`.
   * Lo escribe `uploadAvailability` y lee `getMyAvailability` (equivalente a
   * la tabla de horarios del backend).
   */
  const scheduleStore = new Map<string, AcademicScheduleResponse>();

  return {
    async getMyStaffProfile(user) {
      await user.getIdToken();
      logger.debug("GET /student-staff/me");
      await simulateLatency(300);

      const email = user.email ?? "ana.perez@ufromail.cl";
      const stored = staffStore.find((s) => s.user_email === email);

      // Sin perfil registrado aún → el onboarding parte en /paso-1.
      return stored ? { ...stored } : { user_email: email, status: "sin_perfil" };
    },

    async createStaffProfile(user, profile) {
      await user.getIdToken();
      logger.debug("POST /student-staff/profile → 201");
      await simulateLatency(500);

      // Respuesta igual a la del backend real (StaffProfileResponse),
      // con la carrera resuelta desde el catálogo mock.
      const degree = MOCK_DEGREES.find((d) => d.id_degree === profile.id_degree);
      const created: StaffProfileResponse = {
        id_staff: nextId++,
        user_email: user.email ?? "ana.perez@ufromail.cl",
        user_name: "Ana",
        user_lastname: "Perez",
        user_phone: profile.phone ?? null,
        // El backend real nace "pendiente" (y un coordinador aprueba). En mock
        // se aprueba de inmediato: tras finalizar, paso-3 va directo al
        // dashboard sin pasar por /status ni requerir otro rol para aprobar.
        status: "aprobado",
        rut: profile.rut,
        birth_date: profile.birth_date,
        enrollment_number: profile.enrollment_number,
        degree: degree
          ? {
              id_degree: degree.id_degree,
              degree_name: degree.degree_name,
              faculty_alias: degree.faculty_alias,
              faculty_name: degree.faculty_name,
            }
          : null,
      };

      // Persiste en el store: /student-staff/me y el listado del coordinador
      // lo ven, y las decisiones de estado (aprobar/rechazar) lo actualizan.
      staffStore.push(created);
      return { ...created };
    },

    async uploadAvailability(user, file, year, semester, comments) {
      await user.getIdToken();
      logger.debug("POST /student-staff/availability/upload → 201");
      await simulateLatency(600);

      // Mismo guard que el backend real: exige perfil de laborante creado.
      const email = user.email ?? "ana.perez@ufromail.cl";
      const staff = staffStore.find((s) => s.user_email === email);
      if (!staff?.id_staff) {
        throw new ApiError(
          404,
          "El usuario autenticado no posee un perfil de laborante activo.",
        );
      }

      // El backend valida la extensión antes de parsear.
      if (!/\.(xlsx|xls)$/i.test(file.name)) {
        throw new ApiError(
          400,
          "Formato de archivo no soportado. Debe subir un archivo .xlsx o .xls",
        );
      }

      // Bloques de ejemplo: la "planilla" mock tiene una clase el lunes.
      const now = new Date().toISOString();
      const schedule: AcademicScheduleResponse = {
        id_schedule: staff.id_staff * 10 + semester,
        schedule_id_staff: staff.id_staff,
        schedule_year: year,
        schedule_semester: semester,
        schedule_uploaded_at: now,
        schedule_comments: comments ?? null,
        class_blocks: [
          {
            id_block: 1,
            block_id_schedule: staff.id_staff * 10 + semester,
            block_weekday: 1,
            block_start_time: "08:30:00",
            block_end_time: "09:30:00",
            block_subject_name: "DIS. PROY. ING.",
            block_subject_code: "ICC755-1",
          },
        ],
      };
      // Reemplaza lo previo del periodo (mismo comportamiento que
      // `save_or_replace_schedule` del backend).
      scheduleStore.set(`${staff.id_staff}:${year}:${semester}`, schedule);
      return schedule;
    },

    async getMyAvailability(user, year, semester) {
      await user.getIdToken();
      logger.debug("GET /student-staff/availability");
      await simulateLatency(300);

      const email = user.email ?? "ana.perez@ufromail.cl";
      const staff = staffStore.find((s) => s.user_email === email);
      const schedule = staff?.id_staff
        ? scheduleStore.get(`${staff.id_staff}:${year}:${semester}`)
        : undefined;

      if (!schedule) {
        // Mismo 404 que el backend real cuando no hay horario del periodo.
        throw new ApiError(
          404,
          `No existe un horario registrado para el periodo ${year}-${semester}.`,
        );
      }
      return { ...schedule };
    },

    async updateMyScheduleComment(user, year, semester, comment) {
      await user.getIdToken();
      logger.debug("PATCH /student-staff/availability/comment");
      await simulateLatency(300);

      // Mismo guard que el backend real: sin horario del periodo → 404.
      const email = user.email ?? "ana.perez@ufromail.cl";
      const staff = staffStore.find((s) => s.user_email === email);
      const schedule = staff?.id_staff
        ? scheduleStore.get(`${staff.id_staff}:${year}:${semester}`)
        : undefined;

      if (!schedule) {
        throw new ApiError(
          404,
          `No existe un horario registrado para el periodo ${year}-${semester}.`,
        );
      }

      // `ScheduleCommentUpdate` del backend: solo muta el comentario.
      schedule.schedule_comments = comment;
      return { ...schedule };
    },

    async deleteMyScheduleComment(user, year, semester) {
      await user.getIdToken();
      logger.debug("DELETE /student-staff/availability/comment");
      await simulateLatency(300);

      const email = user.email ?? "ana.perez@ufromail.cl";
      const staff = staffStore.find((s) => s.user_email === email);
      const schedule = staff?.id_staff
        ? scheduleStore.get(`${staff.id_staff}:${year}:${semester}`)
        : undefined;

      if (!schedule) {
        throw new ApiError(
          404,
          `No existe un horario registrado para el periodo ${year}-${semester}.`,
        );
      }

      // El backend elimina asignando `None` (nulo).
      schedule.schedule_comments = null;
      return { ...schedule };
    },

    async getAllStaff(user, statuses) {
      await user.getIdToken();
      logger.debug("GET /student-staff/");
      await simulateLatency(300);

      return statuses && statuses.length > 0
        ? staffStore.filter((s) => statuses.includes(s.status))
        : [...staffStore];
    },

    async updateStaffStatus(user, staffId, status) {
      await user.getIdToken();
      logger.debug(`PATCH /student-staff/${staffId}/status`);
      await simulateLatency(300);

      const profile = staffStore.find((s) => s.id_staff === staffId);
      if (!profile) {
        throw new ApiError(404, "No se encontró el perfil del laborante");
      }
      profile.status = status;
      return { ...profile };
    },
  };
}
