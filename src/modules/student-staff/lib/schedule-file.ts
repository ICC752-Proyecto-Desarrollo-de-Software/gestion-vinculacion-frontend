/**
 * Validación del archivo de planilla de horario (.xlsx/.xls).
 *
 * Usada por el paso-3 del onboarding y por el modal de actualización del
 * horario del dashboard (mismas reglas que el backend).
 */

import { USE_MOCK } from "@/lib/api/config";

/** Límite de tamaño del archivo de horario (igual al hint del dropzone). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Valida la planilla de horario antes de tocar el backend.
 *
 * El drag & drop ignora el `accept` del input, así que la comprobación de
 * extensión se hace acá. El backend acepta `.xlsx` y `.xls` (incluye las
 * exportaciones HTML de la Intranet guardadas como `.xls`.
 *
 * @param file Archivo elegido (click o drag & drop); `null` si no hay.
 * @returns Mensaje de error apto para la UI, o `null` si el archivo es válido.
 */
export function validateScheduleFile(file: File | null): string | null {
  if (USE_MOCK) {
    return null;
  }

  if (!file) return "Adjunta tu planilla de horario (.xlsx o .xls).";
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    return "Formato no soportado: sube tu horario en .xlsx o .xls.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "El archivo supera el máximo de 10MB.";
  }
  return null;
}
