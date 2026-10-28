import type { User } from "firebase/auth";

import type {
  StaffProfileCreate,
  StaffProfileResponse,
  StaffProfileStatus,
} from "@/modules/student-staff/types/student-profile";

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
