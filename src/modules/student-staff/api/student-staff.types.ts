import type { User } from "firebase/auth";

import type {
  StaffProfileCreate,
  StaffProfileResponse,
  StaffProfileStatus,
} from "@/modules/student-staff/types/student-profile";
import type {
  AcademicScheduleResponse,
  AvailabilityCheckRequest,
  AvailabilityCheckResponse,
} from "@/modules/student-staff/types/schedule";

/**
 * Contrato de la API del módulo `student-staff` (perfil del laborante).
 * Lo implementan `student-staff.api.ts` (backend real) y
 * `student-staff.mock.ts` (simulado).
 */
export interface StudentStaffApi {
  /**
   * Consulta si el laborante autenticado ya tiene perfil de registro.
   *
   * Se llama antes de mostrar el onboarding para no pedirle el formulario
   * a quien ya completó el proceso.
   *
   * @returns El perfil con su estado; `status: "sin_perfil"` si aún no registró.
   * @throws {ApiError} Si la red o el backend fallan (el caller decide el fallback).
   *
   * @example
   * const me = await studentStaffApi.getMyStaffProfile(user);
   * if (me.status !== "sin_perfil") router.replace("/");
   */
  getMyStaffProfile(user: User): Promise<StaffProfileResponse>;

  /**
   * Registra el perfil del laborante al terminar el onboarding (pasos 1 y 2).
   *
   * @returns El perfil creado (`StaffProfileResponse`, estado `"pendiente"`).
   * @throws {ApiError} Con un mensaje apto para la UI si el backend rechaza o falla la red.
   *
   * @example
   * const created = await studentStaffApi.createStaffProfile(user, profile);
   * console.log(created.status); // "pendiente"
   */
  createStaffProfile(
    user: User,
    profile: StaffProfileCreate,
  ): Promise<StaffProfileResponse>;

  /**
   * Sube la planilla de horario académico (.xlsx/.xls) del laborante autenticado.
   *
   * Requiere que el perfil de laborante YA exista (`POST /student-staff/profile`
   * debe haberse completado antes): el backend valida el rol y el perfil.
   * Reemplaza los bloques del periodo indicado (idempotente por año+semestre).
   *
   * @param file Planilla de horario en formato `.xlsx` o `.xls`.
   * @param year Año académico (ej: 2026).
   * @param semester Semestre académico (1 o 2).
   * @param comments Comentarios opcionales sobre el horario.
   * @returns El horario procesado con sus bloques extraídos.
   * @throws {ApiError} Si el formato no es soportado (400), no hay perfil (404)
   *                    o falla la red; con un mensaje apto para la UI.
   *
   * @example
   * const schedule = await studentStaffApi.uploadAvailability(user, file, 2026, 1);
   * schedule.class_blocks.length;
   */
  uploadAvailability(
    user: User,
    file: File,
    year: number,
    semester: number,
    comments?: string,
  ): Promise<AcademicScheduleResponse>;

  /**
   * Consulta el horario académico del laborante autenticado para un periodo.
   *
   * @param year Año académico (ej: 2026).
   * @param semester Semestre académico (1 o 2).
   * @returns El horario con sus bloques.
   * @throws {ApiError} Con `status === 404` si aún no hay horario para el
   *   periodo (el caller lo trata como "vacío", no como fallo); con un
   *   mensaje apto para la UI para el resto de los errores.
   *
   * @example
   * const schedule = await studentStaffApi.getMyAvailability(user, 2026, 1);
   * schedule.class_blocks;
   */
  getMyAvailability(
    user: User,
    year: number,
    semester: number,
  ): Promise<AcademicScheduleResponse>;

  /**
   * Actualiza o agrega exclusivamente el comentario del horario del periodo.
   *
   * Requiere que YA exista un horario cargado para el periodo (el backend
   * responde 404 si no hay planilla registrada).
   *
   * @param year Año académico (ej: 2026).
   * @param semester Semestre académico (1 o 2).
   * @param comment Nuevo comentario (máx. 500 caracteres según el backend).
   * @returns El horario completo con el comentario actualizado.
   * @throws {ApiError} Con `status === 404` si aún no hay horario para el
   *   periodo; con un mensaje apto para la UI para el resto de los errores.
   *
   * @example
   * const updated = await studentStaffApi.updateMyScheduleComment(user, 2026, 1, "Disponible tarde");
   * updated.schedule_comments; // "Disponible tarde"
   */
  updateMyScheduleComment(
    user: User,
    year: number,
    semester: number,
    comment: string,
  ): Promise<AcademicScheduleResponse>;

  /**
   * Elimina el comentario del horario del periodo (lo deja en `null`).
   *
   * Requiere que YA exista un horario cargado para el periodo.
   *
   * @param year Año académico (ej: 2026).
   * @param semester Semestre académico (1 o 2).
   * @returns El horario completo con el comentario en `null`.
   * @throws {ApiError} Con `status === 404` si aún no hay horario para el
   *   periodo; con un mensaje apto para la UI para el resto de los errores.
   *
   * @example
   * const cleared = await studentStaffApi.deleteMyScheduleComment(user, 2026, 1);
   * cleared.schedule_comments; // null
   */
  deleteMyScheduleComment(
    user: User,
    year: number,
    semester: number,
  ): Promise<AcademicScheduleResponse>;

  /**
   * Consulta la ocupación de laborantes para un rango horario.
   *
   * La respuesta marca `busy` para cada laborante que tiene al menos un
   * bloque superpuesto con el intervalo solicitado.
   */
  checkStaffAvailability(
    user: User,
    request: AvailabilityCheckRequest,
  ): Promise<AvailabilityCheckResponse>;

  /**
   * Consulta el horario completo y comentario de un laborante por ID.
   *
   * Se usa cuando el coordinador necesita mostrar observaciones del horario
   * de un laborante individual sin depender del bulk check de disponibilidad.
   */
  getStaffAvailabilityById(
    user: User,
    staffId: number,
    year: number,
    semester: number,
  ): Promise<AcademicScheduleResponse>;

  /**
   * Obtiene la lista de todos los laborantes registrados.
   * Requiere permisos de coordinador.
   *
   * @param user El usuario autenticado (coordinador).
   * @param statuses Arreglo opcional de estados para filtrar (ej: ["pendiente", "aprobado"]).
   * @returns Un arreglo con los perfiles de los laborantes.
   * @throws {ApiError} Si el usuario no es coordinador (403) o falla la red.
   */
  getAllStaff(
    user: User,
    statuses?: StaffProfileStatus[]
  ): Promise<StaffProfileResponse[]>;

  /**
   * Actualiza el estado de un laborante (aprobar, rechazar, pendiente).
   * Requiere permisos de coordinador.
   *
   * @param user El usuario autenticado (coordinador).
   * @param staffId El ID del perfil del laborante a modificar.
   * @param status El nuevo estado ("aprobado" | "rechazado" | "pendiente").
   */
  updateStaffStatus(
    user: User,
    staffId: number,
    status: StaffProfileStatus
  ): Promise<StaffProfileResponse>;
}
