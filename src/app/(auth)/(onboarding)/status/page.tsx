"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import {
  X,
  Clock,
  XCircle
} from "lucide-react";

import styles from "./page.module.css";

export default function OnboardingStatusPage() {
  const router = useRouter();
  const { session, status } = useAuth();

  useEffect(() => {
    if (status !== "authenticated") {
      router.replace("/login");
      return;
    }

    const profileStatus = session?.status ?? "sin_perfil";

    if (profileStatus === "sin_perfil") {
      router.replace("/paso-1");
      return;
    }

    if (profileStatus === "aprobado") {
      router.replace("/");
    }
  }, [router, session, status]);

  if (status !== "authenticated") return null;

  const profileStatus = session?.status ?? "sin_perfil";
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
      </div>
    </div>
  );
}
