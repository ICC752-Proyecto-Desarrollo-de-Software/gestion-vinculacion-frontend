/**
 * Validación de los formularios del onboarding (zero-dependency).
 *
 * Todas las reglas viven aquí para que las tres pantallas compartan los
 * mismos mensajes y criterios. En pantalla se muestran como error inline
 * bajo cada campo (ver `FieldError`) y bloquean el avance al siguiente paso.
 *
 * Todas las reglas de negocio de este módulo:
 *  - Todos los campos son obligatorios.
 *  - RUT: formato chileno + dígito verificador.
 *  - Fecha de nacimiento: calendario real, no futura.
 *  - Teléfono: 8 a 15 dígitos, admite `+`, espacios y guiones.
 *  - Matrícula: 6 a 12 dígitos con sufijo opcional `-N`.
 */

import type { StudentProfileDraft } from "./types/student-profile";
import { USE_MOCK } from "@/lib/api/config";

/**
 * En modo mock, se permite continuar aunque los campos del onboarding queden
 * vacíos o inválidos. Esto solo afecta a la UX del onboarding y evita bloquear
 * pruebas locales con datos simulados.
 */
export function shouldSkipOnboardingValidation(): boolean {
  return USE_MOCK;
}

export type OnboardingField =
  | "rut"
  | "birth_date"
  | "phone"
  | "enrollment_number"
  | "faculty"
  | "id_degree";

/** Errores por campo: presente = inválido; ausente = válido. */
export type FieldErrors = Partial<Record<OnboardingField, string>>;

/** Campos en el orden en que aparecen en la UI (paso 1 y 2). */
export const STEP1_FIELDS: OnboardingField[] = ["rut", "birth_date", "phone"];
export const STEP2_FIELDS: OnboardingField[] = [
  "enrollment_number",
  "faculty",
  "id_degree",
];
export const ALL_FIELDS: OnboardingField[] = [...STEP1_FIELDS, ...STEP2_FIELDS];

/** Etiqueta de cada campo para mensajes compuestos (paso 3). */
export const FIELD_LABELS: Record<OnboardingField, string> = {
  rut: "RUT",
  birth_date: "Fecha de nacimiento",
  phone: "Teléfono",
  enrollment_number: "Número de matrícula",
  faculty: "Facultad",
  id_degree: "Carrera",
};

/**
 * `id` de HTML de cada campo (o del primer input del grupo, en el caso de
 * la fecha) para enfocar el primer inválido tras enviar.
 */
export const FIELD_IDS: Record<OnboardingField, string> = {
  rut: "field-rut",
  birth_date: "field-birth_day",
  phone: "field-phone",
  enrollment_number: "field-enrollment_number",
  faculty: "field-faculty",
  id_degree: "field-id_degree",
};

/** Mensaje único para todo campo vacío. */
export const REQUIRED_MSG = "Este campo es obligatorio.";

/**
 * Valida un RUT chileno: `12.345.678-5` o `12345678-5` (puntos opcionales).
 *
 * @returns `true` si el formato es válido y el dígito verificador calza.
 *
 * @example
 * isValidRut("12.345.678-5"); // true
 * isValidRut("12.345.678-9"); // false (DV incorrecto)
 */
export function isValidRut(rut: string): boolean {
  const clean = rut.replace(/\./g, "").replace(/-/g, "").trim().toUpperCase();
  if (!/^\d{7,8}[0-9K]$/.test(clean)) return false;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);

  let sum = 0;
  let mult = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }

  const result = 11 - (sum % 11);
  const expected = result === 11 ? "0" : result === 10 ? "K" : String(result);
  return dv === expected;
}

/**
 * Valida una fecha de nacimiento real y no futura.
 *
 * Rechaza calendarios imposibles (ej. 31/02), años con menos de 4 dígitos
 * y fechas posteriores a hoy.
 */
export function isValidBirthDate(day: string, month: string, year: string): boolean {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) {
    return false;
  }
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (m < 1 || m > 12) return false;

  const date = new Date(y, m - 1, d);
  // Detecta 31/02, 30/02, 31/04… (Date los normaliza al mes siguiente)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return false;
  }
  return date.getTime() <= Date.now();
}

/** Teléfono: dígitos 8–15, admite `+`, espacios y guiones. */
export function isValidPhone(phone: string): boolean {
  if (!/^\+?[\d\s-]+$/.test(phone)) return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

/** Matrícula: 6–12 dígitos con sufijo opcional `-N` (ej. `202312345-1`). */
export function isValidEnrollment(number: string): boolean {
  return /^\d{6,12}(-\d{1,3})?$/.test(number);
}

/** Valida los campos indicados del borrador y devuelve solo los inválidos. *
 *
 * @param draft - Borrador acumulado en los pasos.
 * @param fields - Subconjunto a validar (por defecto, todos).
 * @returns Mapa campo → mensaje; vacío si todo es válido.
 *
 * @example
 * const errors = validateDraft(draft, STEP1_FIELDS);
 * if (Object.keys(errors).length > 0) return; // no avanzar de paso
 */
export function validateDraft(
  draft: StudentProfileDraft,
  fields: OnboardingField[] = ALL_FIELDS,
): FieldErrors {
  const errors: FieldErrors = {};

  if (shouldSkipOnboardingValidation()) {
    return errors;
  }

  for (const field of fields) {
    const message = validateField(draft, field);
    if (message) errors[field] = message;
  }
  return errors;
}

/** Valida un campo individual; `null` si es válido. */
function validateField(draft: StudentProfileDraft, field: OnboardingField): string | null {
  switch (field) {
    case "rut": {
      const v = draft.rut?.trim() ?? "";
      if (!v) return REQUIRED_MSG;
      if (!isValidRut(v)) return "RUT inválido (ej. 12.345.678-5).";
      return null;
    }
    case "birth_date": {
      const d = draft.birth_day?.trim() ?? "";
      const m = draft.birth_month?.trim() ?? "";
      const y = draft.birth_year?.trim() ?? "";
      if (!d || !m || !y) return REQUIRED_MSG;
      if (!isValidBirthDate(d, m, y)) return "Fecha inválida o futura (DD/MM/AAAA).";
      return null;
    }
    case "phone": {
      const v = draft.phone?.trim() ?? "";
      if (!v) return REQUIRED_MSG;
      if (!isValidPhone(v)) return "Teléfono inválido (8 a 15 dígitos, ej. +56 987654321).";
      return null;
    }
    case "enrollment_number": {
      const v = draft.enrollment_number?.trim() ?? "";
      if (!v) return REQUIRED_MSG;
      if (!isValidEnrollment(v)) return "Matrícula inválida (ej. 202312345-1).";
      return null;
    }
    case "faculty": {
      if (!draft.faculty_id) return "Selecciona tu facultad.";
      return null;
    }
    case "id_degree": {
      if (!draft.id_degree) return "Selecciona tu carrera.";
      return null;
    }
  }
}
