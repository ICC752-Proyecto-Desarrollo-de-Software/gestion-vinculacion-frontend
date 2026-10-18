"use client";

/**
 * Proveedor del borrador del onboarding (pasos 1 → 2 → 3).
 *
 * Acumula los datos del formulario entre páginas y los persiste en
 * `localStorage` para que un F5 no pierda lo tipeado. El borrador se limpia
 * solo al enviar el perfil con éxito (o si el usuario lo descarta).
 *
 * Va dentro del layout de `(auth)/(onboarding)`, envuelto por `AuthGuard`.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { StudentProfileDraft } from "../types/student-profile";

/** Clave de persistencia en localStorage. */
const STORAGE_KEY = "onboarding:student-profile-draft";

/** Valor que expone el contexto. */
type OnboardingState = {
  /** Datos acumulados hasta el momento. */
  draft: StudentProfileDraft;
  /** Fusiona un parche en el borrador (y lo persiste). */
  updateDraft: (patch: StudentProfileDraft) => void;
  /** Borra el borrador completo (éxito o abandono del flujo). */
  clearDraft: () => void;
};

const OnboardingContext = createContext<OnboardingState>({
  draft: {},
  updateDraft: () => {},
  clearDraft: () => {},
});

/** Lee el borrador persistido; tolera localStorage no disponible (SSR/prerender). */
function readStoredDraft(): StudentProfileDraft {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StudentProfileDraft) : {};
  } catch {
    return {};
  }
}

/**
 * Hook para leer/escriturar el borrador desde cualquier página del onboarding.
 *
 * @example
 * const { draft, updateDraft } = useOnboarding();
 * <input value={draft.full_name ?? ""} onChange={(e) => updateDraft({ full_name: e.target.value })} />
 */
export const useOnboarding = () => useContext(OnboardingContext);

/**
 * Envuelve las páginas del onboarding con el estado compartido del borrador.
 *
 * @param props.children - Páginas del flujo (paso-1, paso-2, paso-3).
 */
export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  // Estado vacío en el primer render (SSR/prerender); se rehidrata en el effect.
  const [draft, setDraft] = useState<StudentProfileDraft>({});
  const hydrated = useRef(false);

  // 1) Al montar: restaura lo persistido (si venía de un reload).
  useEffect(() => {
    setDraft(readStoredDraft());
  }, []);

  // 2) Persiste en cada cambio, saltándose el primer ciclo (la rehidratación),
  //    para no sobrescribir lo guardado con el estado vacío del primer render.
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // localStorage lleno o bloqueado: el flujo sigue solo en memoria.
    }
  }, [draft]);

  const updateDraft = useCallback((patch: StudentProfileDraft) => {
    setDraft((d) => ({ ...d, ...patch }));
  }, []);

  const clearDraft = useCallback(() => {
    setDraft({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // nada que hacer
    }
  }, []);

  return (
    <OnboardingContext.Provider value={{ draft, updateDraft, clearDraft }}>
      {children}
    </OnboardingContext.Provider>
  );
}
