"use client";

/**
 * Formulario de inicio de sesión con Google.
 *
 * Este componente solo se encarga de abrir el popup de Google y mostrar errores.
 * La validación del ID token con el backend y la decisión de "¿está autenticado?"
 * las toma `AuthProvider`; aquí únicamente se reacciona a su estado.
 */

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/auth-provider";

/**
 * Pantalla de login.
 *
 * Flujo:
 *  1. El usuario pulsa el botón → `signInWithPopup` (Google).
 *  2. `AuthProvider` detecta al usuario y valida el ID token con el backend.
 *  3. Cuando `status` pasa a `"authenticated"`, este componente redirige a `/`.
 *  4. Si el backend rechaza, `AuthProvider` expone `error` y se queda en `/login`.
 *
 * También redirige a `/` si el usuario entra a `/login` con sesión ya válida.
 *
 * Errores mostrados:
 *  - `error`: fallos del popup de Google (cerrado, bloqueado, red…).
 *  - `authError`: rechazo del backend, proveniente de `AuthProvider`.
 */
export default function LoginForm() {
  const router = useRouter();
  const { status, error: authError } = useAuth();

  /** `true` mientras el popup de Google está abierto. */
  const [popupLoading, setPopupLoading] = useState(false);
  /** Error propio del popup de Google. */
  const [error, setError] = useState<string | null>(null);

  // Redirige solo cuando Firebase Y el backend validaron la sesión.
  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [status, router]);

  /**
   * Abre el popup de Google.
   * No redirige ni valida con el backend: eso lo hace `AuthProvider`.
   */
  async function handleGoogleLogin() {
    setPopupLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      // La verificación con el backend la hace AuthProvider
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setPopupLoading(false);
    }
  }

  // Mientras se restaura la sesión, se valida con el backend o se redirige,
  // se oculta el formulario para evitar parpadeos.
  if (status === "loading" || status === "authenticated") {
    return <p>Verificando sesión…</p>;
  }

  return (
    <div>
      <h1>Iniciar sesión</h1>

      <button type="button" onClick={handleGoogleLogin} disabled={popupLoading}>
        {popupLoading ? "Iniciando sesión…" : "Iniciar sesión con Google"}
      </button>

      {(error ?? authError) && <p>{error ?? authError}</p>}
    </div>
  );
}
