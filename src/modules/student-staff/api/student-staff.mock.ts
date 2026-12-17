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
import { MOCK_SESSION_EMAIL, MOCK_SESSION_ROLE } from "@/lib/api/config";

import type { StudentStaffApi } from "./student-staff.types";
import { createLogger } from "@/lib/api/logger";
import { MOCK_DEGREES } from "@/modules/academics/api/academic.mock";
import type { StaffProfileResponse } from "../types/student-profile";
import type { AcademicScheduleResponse, AvailabilityCheckResponse } from "../types/schedule";

const logger = createLogger("mock api");

export function createStudentStaffMockApi(): StudentStaffApi {
  const degreeInfo = (idDegree: number) => {
    const degree = MOCK_DEGREES.find((item) => item.id_degree === idDegree);
    if (!degree) return null;

    return {
      id_degree: degree.id_degree,
      degree_name: degree.degree_name,
      faculty_name: degree.faculty_name,
      faculty_alias: degree.faculty_alias,
    };
  };

  const activityStaffProfiles: StaffProfileResponse[] = [
    [20, "benjamin.araya@ufromail.cl", "Benjamín", "Araya", "20.100.020-1", 28],
    [21, "fernanda.castro@ufromail.cl", "Fernanda", "Castro", "20.100.021-K", 42],
    [22, "nicolas.fuentes@ufromail.cl", "Nicolás", "Fuentes", "20.100.022-8", 21],
    [23, "javiera.silva@ufromail.cl", "Javiera", "Silva", "20.100.023-6", 10],
    [24, "diego.contreras@ufromail.cl", "Diego", "Contreras", "20.100.024-4", 7],
    [25, "isidora.vega@ufromail.cl", "Isidora", "Vega", "20.100.025-2", 39],
    [26, "sebastian.rojas@ufromail.cl", "Sebastián", "Rojas", "20.100.026-0", 30],
    [27, "florencia.nunez@ufromail.cl", "Florencia", "Núñez", "20.100.027-9", 16],
    [28, "rafael.ortiz@ufromail.cl", "Rafael", "Ortiz", "20.100.028-7", 17],
    [29, "trinidad.alvarez@ufromail.cl", "Trinidad", "Álvarez", "20.100.029-5", 14],
    [30, "antonio.bustos@ufromail.cl", "Antonio", "Bustos", "20.100.030-3", 45],
    [31, "catalina.munoz@ufromail.cl", "Catalina", "Muñoz", "20.100.031-1", 36],
    [32, "ana.perez@ufromail.cl", "Ana", "Pérez", "20.100.032-K", 28],
    [33, "laborante1@ufromail.cl", "Martín", "Laborante Uno", "20.100.033-8", 20],
    [34, "laborante2@ufromail.cl", "Carla", "Laborante Dos", "20.100.034-6", 42],
    [35, "laborante3@ufromail.cl", "Esteban", "Laborante Tres", "20.100.035-4", 39],
  ].map(([idStaff, email, name, lastname, rut, degreeId]) => ({
    id_staff: Number(idStaff),
    user_email: String(email),
    user_name: String(name),
    user_lastname: String(lastname),
    status: "aprobado" as const,
    rut: String(rut),
    degree: degreeInfo(Number(degreeId)),
  }));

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
      degree: {
        id_degree: 7,
        degree_name: "Ingeniería Comercial",
        faculty_name: "Economía y Administración",
        faculty_alias: "EYA",
      },
    },
    {
      id_staff: 11,
      user_email: "pendiente.dos@ufromail.cl",
      user_name: "Pendiente",
      user_lastname: "Dos",
      status: "pendiente",
      rut: "20.000.002-8",
      degree: {
        id_degree: 42,
        degree_name: "Química y Farmacia",
        faculty_name: "Medicina",
        faculty_alias: "MED",
      },
    },
    {
      id_staff: 1,
      user_email: "camila.rojas@ufromail.cl",
      user_name: "Camila",
      user_lastname: "Rojas",
      status: "aprobado",
      rut: "12.345.678-9",
      degree: {
        id_degree: 1,
        degree_name: "Ingeniería Civil Informática",
        faculty_name: "Ingeniería",
        faculty_alias: "ING",
      },
    },
    {
      id_staff: 2,
      user_email: "diego.muñoz@ufromail.cl",
      user_name: "Diego",
      user_lastname: "Muñoz",
      status: "aprobado",
      rut: "9.876.543-2",
      degree: {
        id_degree: 2,
        degree_name: "Contador Público Auditor",
        faculty_name: "Economía y Administración",
        faculty_alias: "EYA",
      },
    },
    {
      id_staff: 3,
      user_email: "fernanda.soto@ufromail.cl",
      user_name: "Fernanda",
      user_lastname: "Soto",
      status: "aprobado",
      rut: "15.432.109-K",
      degree: {
        id_degree: 3,
        degree_name: "Pedagogía en Educación Básica",
        faculty_name: "Educación",
        faculty_alias: "EDU",
      },
    },
    {
      id_staff: 4,
      user_email: "ignacio.perez@ufromail.cl",
      user_name: "Ignacio",
      user_lastname: "Pérez",
      status: "aprobado",
      degree: {
        id_degree: 4,
        degree_name: "Derecho",
        faculty_name: "Derecho",
        faculty_alias: "DER",
      },
    },
    {
      id_staff: 5,
      user_email: "macarena.rios@ufromail.cl",
      user_name: "Macarena",
      user_lastname: "Ríos",
      status: "aprobado",
      degree: {
        id_degree: 5,
        degree_name: "Medicina",
        faculty_name: "Medicina",
        faculty_alias: "MED",
      },
    },
    {
      id_staff: 6,
      user_email: "rodrigo.fuentes@ufromail.cl",
      user_name: "Rodrigo",
      user_lastname: "Fuentes",
      status: "aprobado",
      degree: {
        id_degree: 6,
        degree_name: "Psicología",
        faculty_name: "Humanidades",
        faculty_alias: "HUM",
      },
    },
    {
      id_staff: 7,
      user_email: "sofia.herrera@ufromail.cl",
      user_name: "Sofía",
      user_lastname: "Herrera",
      status: "aprobado",
      degree: {
        id_degree: 7,
        degree_name: "Biología",
        faculty_name: "Ciencias",
        faculty_alias: "CIE",
      },
    },
    {
      id_staff: 8,
      user_email: "valentina.castro@ufromail.cl",
      user_name: "Valentina",
      user_lastname: "Castro",
      status: "aprobado",
      degree: {
        id_degree: 8,
        degree_name: "Arquitectura",
        faculty_name: "Ingeniería",
        faculty_alias: "ING",
      },
    },
    ...activityStaffProfiles,
  ];

  const completeScheduleSeed: Record<number, AcademicScheduleResponse> = {
    1: {
      id_schedule: 11,
      schedule_id_staff: 1,
      schedule_year: 2026,
      schedule_semester: 2,
      schedule_uploaded_at: new Date("2026-03-01T09:00:00").toISOString(),
      schedule_comments: "Disponible solo en la tarde; no puede atender actividades antes de las 15:00.",
      class_blocks: [
        {
          id_block: 1,
          block_id_schedule: 11,
          block_weekday: 2,
          block_start_time: "09:00:00",
          block_end_time: "10:30:00",
          block_subject_name: "Programación II",
          block_subject_code: "ICC210",
        },
      ],
    },
    3: {
      id_schedule: 33,
      schedule_id_staff: 3,
      schedule_year: 2026,
      schedule_semester: 2,
      schedule_uploaded_at: new Date("2026-03-01T09:00:00").toISOString(),
      schedule_comments: "La semana de evaluación no atiende actividades ni después de las 12:00.",
      class_blocks: [
        {
          id_block: 3,
          block_id_schedule: 33,
          block_weekday: 3,
          block_start_time: "11:00:00",
          block_end_time: "12:30:00",
          block_subject_name: "Didáctica",
          block_subject_code: "PED120",
        },
      ],
    },
    5: {
      id_schedule: 55,
      schedule_id_staff: 5,
      schedule_year: 2026,
      schedule_semester: 2,
      schedule_uploaded_at: new Date("2026-03-01T09:00:00").toISOString(),
      schedule_comments: "Trae horario clínico en la tarde; solo disponible en horario de mañana por excepción.",
      class_blocks: [
        {
          id_block: 5,
          block_id_schedule: 55,
          block_weekday: 2,
          block_start_time: "15:00:00",
          block_end_time: "17:00:00",
          block_subject_name: "Anatomía",
          block_subject_code: "MED310",
        },
      ],
    },
    7: {
      id_schedule: 77,
      schedule_id_staff: 7,
      schedule_year: 2026,
      schedule_semester: 2,
      schedule_uploaded_at: new Date("2026-03-01T09:00:00").toISOString(),
      schedule_comments: "Asiste a laboratorio temprano; no acepta actividades antes de las 10:30.",
      class_blocks: [
        {
          id_block: 7,
          block_id_schedule: 77,
          block_weekday: 2,
          block_start_time: "08:30:00",
          block_end_time: "09:30:00",
          block_subject_name: "Biología celular",
          block_subject_code: "BIO110",
        },
      ],
    },
  };

  /**
   * Horario subido en esta sesión, por clave `${staffId}:${year}:${semester}`.
   * Lo escribe `uploadAvailability` y lee `getMyAvailability` (equivalente a
   * la tabla de horarios del backend).
   */
  const scheduleStore = new Map<string, AcademicScheduleResponse>();

  /**
   * Bloques ocupados del mock para probar la disponibilidad masiva.
   *
   * Todas las pruebas de ocupación caen en el mismo día fijo para que sea
   * sencillo reproducir en la UI: 2026-11-05.
   */
  const busyBlocksByStaffId = new Map<number, Array<{ start: string; end: string; subject_name: string; subject_code: string }>>([
    [1, [{ start: "2026-11-05T09:00:00", end: "2026-11-05T10:30:00", subject_name: "Programación II", subject_code: "ICC210" }]],
    [3, [{ start: "2026-11-05T11:00:00", end: "2026-11-05T12:30:00", subject_name: "Didáctica", subject_code: "PED120" }]],
    [5, [{ start: "2026-11-05T15:00:00", end: "2026-11-05T17:00:00", subject_name: "Anatomía", subject_code: "MED310" }]],
    [7, [{ start: "2026-11-05T08:30:00", end: "2026-11-05T09:30:00", subject_name: "Biología celular", subject_code: "BIO110" }]],
  ]);

  /** Ids para los perfiles creados en modo mock (los semillas usan 10 y 11). */
  let nextId = 100;

  const overlaps = (start: string, end: string, blockStart: string, blockEnd: string) => {
    const aStart = new Date(start).getTime();
    const aEnd = new Date(end).getTime();
    const bStart = new Date(blockStart).getTime();
    const bEnd = new Date(blockEnd).getTime();

    return aStart < bEnd && aEnd > bStart;
  };

  /**
   * La semilla de comentarios se inserta aquí para que nunca falle en runtime.
   * Los horarios de ejemplo y los comentarios viven en la misma estructura.
   */
  for (const [staffId, schedule] of Object.entries(completeScheduleSeed)) {
    scheduleStore.set(`${Number(staffId)}:${schedule.schedule_year}:${schedule.schedule_semester}`, schedule);
  }

  return {
    async getMyStaffProfile(user) {
      await user.getIdToken();
      logger.debug("GET /student-staff/me");
      await simulateLatency(300);

      const email = user.email ?? MOCK_SESSION_EMAIL;
      const stored = staffStore.find((s) => s.user_email === email);

      // Sin perfil registrado aún → el onboarding parte en /paso-1.
      // Si el rol mock es coordinador, se fuerza un estado vacio para probar
      // permisos del coordinador sin entrar al onboarding.
      if (MOCK_SESSION_ROLE === "coordinador") {
        return {
          user_email: email,
          status: "sin_perfil",
        };
      }

      return stored ? { ...stored } : { user_email: email, status: "sin_perfil" };
    },

    async createStaffProfile(user, profile) {
      await user.getIdToken();
      logger.debug("POST /student-staff/profile → 201");
      await simulateLatency(500);

      const email = user.email ?? MOCK_SESSION_EMAIL;
      const degree = MOCK_DEGREES.find((d) => d.id_degree === profile.id_degree);
      const created: StaffProfileResponse = {
        id_staff: nextId++,
        user_email: email,
        user_name: MOCK_SESSION_ROLE === "coordinador" ? "Ana" : "Ana",
        user_lastname: MOCK_SESSION_ROLE === "coordinador" ? "Coordinador" : "Perez",
        user_phone: profile.phone ?? null,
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

    async getStaffAvailabilityById(user, staffId, year, semester) {
      await user.getIdToken();
      logger.debug("GET /student-staff/availability/staff/{staffId}");
      await simulateLatency(250);

      const schedule = scheduleStore.get(`${staffId}:${year}:${semester}`);
      if (!schedule) {
        throw new ApiError(
          404,
          `No existe un horario registrado para el laborante ${staffId} en el periodo ${year}-${semester}.`,
        );
      }

      return { ...schedule };
    },

    async checkStaffAvailability(user, payload) {
      await user.getIdToken();
      logger.debug("POST /student-staff/availability/check");
      await simulateLatency(300);

      const requestedStaffIds = payload.staff_ids ?? [];
      const results = requestedStaffIds.map((id) => {
        const blocks = busyBlocksByStaffId.get(id) ?? [];
        const overlappingBlocks = blocks
          .filter((block) => overlaps(payload.start_datetime, payload.end_datetime, block.start, block.end))
          .map((block) => ({
            block_subject_code: block.subject_code,
            block_subject_name: block.subject_name,
            block_weekday: 1,
            block_start_time: block.start.slice(11, 19),
            block_end_time: block.end.slice(11, 19),
          }));

        return {
          id_staff: id,
          staff_name: "Laborante",
          staff_email: `staff-${id}@ufromail.cl`,
          has_schedule: true,
          // Mismo nombre de campo que el backend (`is_busy`).
          is_busy: overlappingBlocks.length > 0,
          overlapping_blocks: overlappingBlocks,
        };
      });

      // Mismo envelope que el backend: `start_datetime`/`end_datetime`.
      return {
        start_datetime: payload.start_datetime,
        end_datetime: payload.end_datetime,
        year: payload.year ?? 2026,
        semester: payload.semester ?? 1,
        results,
        missing_staff_ids: [],
      } satisfies AvailabilityCheckResponse;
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
