"use client";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { routeForStaffStatus } from "@/modules/auth/staff-routes";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";
import { useRouter } from "next/navigation";

import styles from "./LoginForm.module.css";
import shared from "@/styles/shared.module.css";

export default function LoginForm() {
  const router = useRouter();
  const { status, session, error: authError } = useAuth();
  const [popupLoading, setPopupLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLaborante = session?.role === "laborante";

  // Coordinadores (y cualquier rol que no sea laborante) van al dashboard.
  useEffect(() => {
    if (status === "authenticated" && !isLaborante) router.replace("/");
  }, [status, isLaborante, router]);

  // Laborantes: la ruta depende del estado del perfil (GET /student-staff/me):
  // "sin_perfil" = formulario; "pendiente"/"rechazado" = vista /status;
  // "aprobado" = dashboard. El estado lo publica `StaffStatusProvider`
  // (layout raíz): una sola petición por sesión para toda la app.
  const check = useStaffStatus();

  useEffect(() => {
    if (check.state === "error") {
      // Sin estado conocible (red/caída): al formulario. Si ya registró,
      // el 409 de duplicado lo frenará al enviar.
      router.replace("/paso-1");
      return;
    }
    if (check.state !== "ready" || !check.profileStatus) return;
    router.replace(routeForStaffStatus(check.profileStatus));
  }, [check.state, check.profileStatus, router]);

  async function handleGoogleLogin() {
    setPopupLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setPopupLoading(false);
    }
  }

  // Verificando sesión o redirigiendo (la redirección post-login la decide
  // `PostLoginRedirect`, en la capa app, para no acoplar este módulo a
  // `student-staff`).
  if (status === "loading" || status === "authenticated") {
    return (
      <div className={styles["login-form__loading"]}>
        <div className={styles["login-form__spinner"]}></div>
        <p className={styles["login-form__loading-text"]}>Verificando sesión…</p>
      </div>
    );
  }

  return (
    <div className={styles["login-form"]}>
      <div className={styles["login-form__header"]}>
        <h2 className={styles["login-form__title"]}>
          Bienvenido a Vinculación Temprana
        </h2>
        <p className={styles["login-form__subtitle"]}>
          Organiza y gestiona tus actividades de Vinculación Temprana como
          Coordinador o Laborante.
        </p>
      </div>

      <div className={styles["login-form__action"]}>
        {(error ?? authError) && <div className={styles["login-form__error"]}>{error ?? authError}</div>}
        
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={popupLoading}
          className={`${styles["login-form__button"]} ${shared["btn-secondary"]}`}
        >
          <svg className={styles["login-form__google-icon"]} viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{popupLoading ? "Iniciando sesión…" : "Continuar con Google"}</span>
        </button>

        <p className={styles["login-form__footnote"]}>
          Regístrate o inicia sesión con tu cuenta institucional UFRO.
        </p>
      </div>
    </div>
  );
}
