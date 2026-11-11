/**
 * Implementación real (HTTP) de la API de asistencia (módulo `activities` del
 * backend FastAPI).
 *
 * Cada método se limita a llamar a `request` y convertir DTO ↔ dominio con el
 * mapper. El manejo de token, headers, errores y `detail` de FastAPI vive en
 * `@/lib/api`.
 */

import type { User } from "firebase/auth";

import { request } from "@/lib/api/http";

import type { AttendanceUpdate } from "../types/attendance";
import type { ActivityAttendanceDTO } from "./attendance.dto";
import { toActivityAttendance, toUpdateDto } from "./attendance.mapper";
import type { AttendanceApi, GetAttendanceOptions } from "./attendance.types";

const BASE_PATH = "/activities";

function attendancePath(activityId: string): string {
  return `${BASE_PATH}/${encodeURIComponent(activityId)}/attendance`;
}

export const attendanceHttpApi: AttendanceApi = {
  async get(user: User, activityId: string, { signal }: GetAttendanceOptions = {}) {
    const dto = await request<ActivityAttendanceDTO>(attendancePath(activityId), {
      user,
      signal,
      errorMessages: {
        403: "No tienes permisos para consultar la asistencia de esta actividad.",
        404: "La actividad ya no existe.",
        500: "No se pudo cargar la asistencia.",
      },
      fallbackMessage: "No se pudo cargar la asistencia",
    });

    return toActivityAttendance(dto);
  },

  async update(user: User, activityId: string, updates: AttendanceUpdate[]) {
    const dto = await request<ActivityAttendanceDTO>(attendancePath(activityId), {
      user,
      method: "PATCH",
      body: toUpdateDto(updates),
      errorMessages: {
        403: "No tienes permisos para registrar la asistencia de esta actividad.",
        404: "La actividad ya no existe.",
        500: "No se pudo guardar la asistencia.",
      },
      fallbackMessage: "No se pudo guardar la asistencia",
    });

    return toActivityAttendance(dto);
  },
};
