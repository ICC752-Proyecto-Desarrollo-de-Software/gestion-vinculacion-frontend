"use client";

/**
 * Vista de estado del perfil del laborante: muestra si está `pendiente` de
 * revisión o si fue `rechazado`.
 *
 * El estado sale de `GET /student-staff/me` (compartido por `AuthGuard` vía
 * `StaffStatusProvider`), no de la sesión: `AuthSession` no incluye el estado
 * del perfil (`GET /auth/verify` no lo envía).
 *
 * `sin_perfil` y `aprobado` no se ven aquí: `AuthGuard` ya redirige a
 * `/paso-1` y a `/` respectivamente (esta página devuelve `null` mientras
 * ocurre). Si la consulta falla, se ofrece reintentar.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { clearSessionCookie } from "@/lib/session-cookie";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { useStaffStatus } from "@/modules/auth/providers/staff-status-provider";
import {
  Clock,
  XCircle,
  RefreshCw
} from "lucide-react";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

export default function OnboardingStatusPage() {
  const router = useRouter();
  const { status } = useAuth();
  const { state, profileStatus, refresh } = useStaffStatus();
  const [retrying, setRetrying] = useState(false);

  // Esta pantalla es un callejón sin menú lateral: ofrece salir de la sesión.
  const handleLogout = async () => {
    try {
      clearSessionCookie();
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  // Sin sesión → al login (mismo criterio que AuthGuard).
  useEffect(() => {
    if (status !== "authenticated") router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated") return null;

  // Sin estado conocible (o mientras se reintenta): ofrece volver a consultar.
  if (state === "error" || retrying) {
    return (
      <div className={styles["page"]}>
        <div className={styles["status__card"]}>
          <p className={styles["status__description"]}>
            No pudimos verificar el estado de tu perfil.
          </p>
          <button
            type="button"
            disabled={retrying}
            className={`${shared["btn-secondary"]} ${styles["status__retry"]}`}
            onClick={async () => {
              setRetrying(true);
              await refresh();
              setRetrying(false);
            }}
          >
            {retrying ? "Reintentando…" : (
              <>
                <RefreshCw size={16} /> Reintentar
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Estado aún no confirmado (o confirmado como sin_perfil/aprobado, casos
  // que AuthGuard manda a otra ruta): nada que mostrar todavía.
  if (state !== "ready" || !profileStatus) return null;
  if (profileStatus === "sin_perfil" || profileStatus === "aprobado") return null;

  const isPending = profileStatus === "pendiente";

  return (
    <div className={styles["page"]}>
      <div className={styles["status__card"]}>
        <div className={styles["status__icon-container"]}>
        {isPending ? (
          <Clock className={styles["status__icon--pending"]} />
        ) : (
          <XCircle className={styles["status__icon--rejected"]} />
        )}
      </div>                                      
        <h1 className={styles["status__title"]}>
          {isPending ? "Tu perfil está en revisión" : "Tu perfil fue rechazado"}
        </h1>
        <p className={styles["status__description"]}>
          {isPending
            ? "Todavía falta que tu perfil sea aprobado por el equipo. Te avisaremos cuando exista una resolución."
            : "Tu perfil no fue aceptado en esta revisión. Revisa la información o contacta al equipo para más detalles."}
        </p>
        <button 
          type="button" 
          onClick={handleLogout} 
          className={`${shared["btn-secondary"]} ${styles["status__logout"]}`}
        >
          Volver a Inicio
        </button>
      </div>
    </div>
  );
}
