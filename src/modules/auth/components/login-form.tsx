// src/modules/auth/components/login-form.tsx
"use client";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/modules/auth/providers/auth-provider";

export default function LoginForm() {
  const router = useRouter();
  const { status, error: authError } = useAuth();

  const [popupLoading, setPopupLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirige solo cuando Firebase Y el backend validaron la sesión.
  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      const isCreated = process.env.NEXT_PUBLIC_IS_CREATED === "true";

      if (!isCreated) {
        router.replace("/paso-1");
      } else {
        router.replace("/");
      }
    }
  }, [status, router]);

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

  // Mientras se restaura la sesión, se valida con el backend o se redirige
  if (status === "loading" || status === "authenticated") {
    return (
      <div className="flex flex-col items-center justify-center space-y-3 py-12">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-600">
          Verificando sesión…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      {/* Títulos institucionales */}
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Bienvenido a Vinculación Temprana
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Organiza y gestiona tus actividades de Vinculación Temprana como
          Coordinador o Laborante.
        </p>
      </div>

      {/* Botón de Google estilizado */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={popupLoading}
        className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50"
      >
        {/* Logo de Google SVG básico */}
        <svg className="w-5 h-5" viewBox="0 0 24 24">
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
        <span>
          {popupLoading ? "Iniciando sesión…" : "Continuar con Google"}
        </span>
      </button>

      {/* Manejo de errores */}
      {(error ?? authError) && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl">
          {error ?? authError}
        </div>
      )}

      <p className="text-xs text-center text-slate-400">
        Regístrate o inicia sesión con tu cuenta institucional UFRO.
      </p>
    </div>
  );
}
