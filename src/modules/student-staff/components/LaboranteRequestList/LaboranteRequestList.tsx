"use client";

import { useEffect, useState } from "react";
import styles from "./LaboranteRequestList.module.css";
import shared from "@/styles/shared.module.css";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { StaffProfileResponse, StaffProfileStatus } from "../../types/student-profile";
import { studentStaffHttpApi } from "../../api/student-staff.api";


export default function LaboranteRequestList() {
  const { user } = useAuth();
  
  const [items, setItems] = useState<StaffProfileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchPendingStaff = async () => {
      try {
        setIsLoading(true);
        // Hacemos la llamada filtrando solo por "pendiente"
        const pendingStaff = await studentStaffHttpApi.getAllStaff(user, ["pendiente"]);
        setItems(pendingStaff);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al cargar las solicitudes");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPendingStaff();
  }, [user]);

  const handleDecision = async (id: number | null | undefined, newStatus: StaffProfileStatus) => {
    if (!id || !user) return;

    try {
      setProcessingId(id); // Bloqueamos los botones de este ítem
      
      // 1. Llamada real al backend (PATCH /student-staff/{id}/status)
      await studentStaffHttpApi.updateStaffStatus(user, id, newStatus);
      
      // 2. Si es exitoso, quitamos al laborante de la lista local
      setItems((currentItems) => currentItems.filter((request) => request.id_staff !== id));
      
    } catch (err) {
      // Idealmente aquí mostrarías un Toast o una alerta de error
      alert(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al procesar la solicitud.",
      );
    } finally {
      setProcessingId(null); // Desbloqueamos los botones
    }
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
                      onClick={() => handleDecision(id, "aprobado")}
                      disabled={processingId === id}
                      className={`${styles["request-item__button"]} ${shared["btn-primary"]}`}
                    >
                      Aceptar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(id, "rechazado")}
                      disabled={processingId === id}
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