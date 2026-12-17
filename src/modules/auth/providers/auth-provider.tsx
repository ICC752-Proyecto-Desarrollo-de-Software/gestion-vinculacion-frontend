"use client";

/**
 * Proveedor global de autenticación.
 *
 * Mantiene un único listener de Firebase para toda la aplicación y expone el
 * estado de sesión mediante el hook `useAuth()`.
 *
 * Regla clave: `status === "authenticated"` significa que Firebase autenticó 
 * al usuario  Y  el backend validó su ID token.
 * 
 * Mientras el backend no responde, el estado es `"loading"` y `user` es `null`,
 * por lo que ninguna ruta protegida se muestra antes de tiempo.
 *
 * Debe colocarse en el layout raíz (`app/layout.tsx`) para cubrir también `/login`.
 */

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { ApiError } from "@/lib/api/errors";
import { setSessionCookie, clearSessionCookie } from "@/lib/session-cookie";
import type { AuthSession } from "../types/session";
import { authApi } from "@/modules/auth/api";

/**
 * Estados posibles de la sesión.
 * - `loading`: restaurando sesión o esperando respuesta del backend.
 * - `authenticated`: Firebase y backend validaron al usuario.
 * - `unauthenticated`: no hay sesión o fue rechazada.
 */
type Status = "loading" | "authenticated" | "unauthenticated";

/** Valor que expone el contexto de autenticación. */
type AuthState = { 
  /** Usuario de Firebase. Solo está presente cuando `status` es `"authenticated"`. */
  user: User | null; 
  /** Datos de sesión devueltos por el backend (email, nombre, rol, estado). */
  session: AuthSession | null;
  /** Estado actual de la sesión. */
  status: Status; 
  /** Mensaje de error si el backend rechazó la sesión; `null` en otro caso. */
  error: string | null 
};

const AuthContext = createContext<AuthState>({
  user: null,
  session: null,
  status: "loading",
  error: null,
});

/**
 * Hook para leer el estado de autenticación desde cualquier componente cliente.
 *
 * @returns `{ user, session, status, error }` (ver `AuthState`).
 *
 * @example
 * const { status, session } = useAuth();
 * if (status === "authenticated") console.log(session?.role);
 */
export const useAuth = () => useContext(AuthContext);

/**
 * Componente que provee el estado de autenticación a sus hijos.
 *
 * Flujo ante cada cambio de sesión de Firebase:
 *  1. Sin usuario → `unauthenticated`.
 *  2. Con usuario → `loading` y se valida el ID token con el backend.
 *  3. Backend OK → `authenticated`.
 *  4. Backend rechaza o falla → `unauthenticated` + `error` + `signOut`.
 *
 * Se usa `onAuthStateChanged` (y no `onIdTokenChanged`) para que la validación
 * solo ocurra en login, logout y restauración de sesión, no en cada renovación
 * horaria del token.
 *
 * @param props.children - Árbol de componentes que tendrá acceso a `useAuth()`.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    status: "loading",
    error: null,
  });

  useEffect(() => {
    // onAuthStateChanged solo se dispara en login, logout y al restaurar sesión
    // (a diferencia de onIdTokenChanged, que también lo hace al renovar el token)
    return onAuthStateChanged(auth, async (user) => {
      // Sin sesión: conserva el error previo para poder mostrarlo en el login.
      if (!user) {
        setState((s) => ({ user: null, session: null, status: "unauthenticated", error: s.error }));
        clearSessionCookie();
        return;
      }

      // Hay usuario en Firebase, pero aún no se confía en él.
      setState({ user: null, session: null, status: "loading", error: null });

      try {
        const session = await authApi.verifySession(user);
        if (!session) throw new Error("rechazado");
        setState({ user, session, status: "authenticated", error: null });
        setSessionCookie(session.role);
      } catch (err) {
        // Un 403 trae el motivo real del backend (p. ej. coordinador sin
        // pre-registro); el resto ve un mensaje genérico.
        setState({
          user: null,
          session: null,
          status: "unauthenticated",
          error:
            err instanceof ApiError && err.status === 403
              ? err.message
              : "El servidor no validó tu sesión.",
        });
        clearSessionCookie();
        await signOut(auth); // Limpia la sesión de Firebase
      }
    });
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}