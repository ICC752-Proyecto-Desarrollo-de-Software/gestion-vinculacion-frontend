"use client";

import { useEffect, useState } from "react";
import styles from "./LaboranteRequestList.module.css";
import shared from "@/styles/shared.module.css";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { StaffProfileResponse } from "../../types/student-profile";
import { studentStaffHttpApi } from "../../api/student-staff.api";

export type LaboranteRequest = {
  id: string;
  name: string;
  email: string;
};

interface LaboranteRequestListProps {
  requests: LaboranteRequest[];
}

export default function LaboranteRequestList({
  requests,
}: LaboranteRequestListProps) {
  const { user } = useAuth();
  
  const [items, setItems] = useState<StaffProfileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchPendingStaff = async () => {
      try {
        setIsLoading(true);
        // Hacemos la llamada filtrando solo por "pendiente"
        const pendingStaff = await studentStaffHttpApi.getAllStaff(user, ["pendiente"]);
        setItems(pendingStaff);
      } catch (err: any) {
        setError(err.message || "Error al cargar las solicitudes");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPendingStaff();
  }, [user]);
// Nota: Esto actualiza la UI localmente. Deberás conectar esto al endpoint 
  // que cambia el estado a "aprobado" o "rechazado" en un futuro.
  const handleDecision = (id: number | null | undefined) => {
    if (!id) return;
    setItems((currentItems) => currentItems.filter((request) => request.id_staff !== id));
  };

  if (isLoading) {
    return <div className={styles["request-list__empty"]}>Cargando solicitudes...</div>;
  }

  if (error) {
    return <div className={styles["request-list__empty"]}>Error: {error}</div>;
  }

  return (
    <section className={styles["request-list"]} aria-label="Solicitudes de laborantes">
      {items.length === 0 ? (
        <span className={styles["request-list__empty"]}>
          No hay solicitudes pendientes.
        </span>
      ) : (
        <>
          <div className={styles["request-list__info"]}>
            <span className={styles["request-list__info-count"]}>
              {items.length}
            </span>
            <span>
               Pendientes
            </span>
          </div>
          <ul className={styles["request-list__items"]}>
            {items.map((staff) => {
              // Mapeamos los datos del backend a variables más amigables
              const id = staff.id_staff;
              const name = `${staff.user_name || ""} ${staff.user_lastname || ""}`.trim() || "Sin nombre";
              const email = staff.user_email;

              return (
                <li key={id} className={styles["request-item"]}>
                  <div className={styles["request-item__content"]}>
                    <p className={styles["request-item__name"]}>{name}</p>
                    <p className={styles["request-item__email"]}>{email}</p>
                  </div>

                  <div className={styles["request-item__actions"]}>
                    <button
                      type="button"
                      onClick={() => handleDecision(id)}
                      className={`${styles["request-item__button"]} ${shared["btn-primary"]}`}
                    >
                      Aceptar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(id)}
                      className={`${styles["request-item__button"]} ${shared["btn-secondary"]}`}
                    >
                      Rechazar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}