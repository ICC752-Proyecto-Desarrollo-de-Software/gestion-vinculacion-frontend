"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { StaffProfileResponse, StaffProfileStatus } from "../../types/student-profile";
import { studentStaffApi } from "../../api";

import { LaboranteIdentity } from "../LaboranteIdentity/LaboranteIdentity";

import styles from "./LaboranteRequestList.module.css";
import shared from "@/styles/shared.module.css";

export interface LaboranteRequestListProps {
  /**
   * Se dispara tras aprobar una solicitud con éxito: la página lo usa para
   * refrescar el listado de laborantes aprobados que va debajo.
   */
  onApproved?: () => void;
  /**
   * Notifica el número de solicitudes pendientes en cada cambio del listado.
   * La página lo usa para el conteo del chip «Solicitudes» del filtro de
   * sección, que debe ser correcto aunque esta sección esté oculta.
   */
  onCountChange?: (count: number) => void;
}

export default function LaboranteRequestList({
  onApproved,
  onCountChange,
}: LaboranteRequestListProps) {
  const { user } = useAuth();
  
  const [items, setItems] = useState<StaffProfileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<number | null>(null);

  // Mantiene el conteo del chip «Solicitudes» de la página al día (también
  // tras aceptar/rechazar, que muta `items` localmente).
  useEffect(() => {
    onCountChange?.(items.length);
  }, [items, onCountChange]);

  useEffect(() => {
    if (!user) return;

    const fetchPendingStaff = async () => {
      try {
        setIsLoading(true);
        // Hacemos la llamada filtrando solo por "pendiente"
        const pendingStaff = await studentStaffApi.getAllStaff(user, ["pendiente"]);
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
      await studentStaffApi.updateStaffStatus(user, id, newStatus);
      
      // 2. Si es exitoso, quitamos al laborante de la lista local
      setItems((currentItems) => currentItems.filter((request) => request.id_staff !== id));

      // 3. Avisa a la página para refrescar el listado de aprobados
      if (newStatus === "aprobado") onApproved?.();
      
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
    <section 
      className={`${shared.card} ${styles["request-list"]}`} 
      aria-label="Solicitudes de laborantes"
    >
      {items.length === 0 ? (
        <span className={styles["request-list__empty"]}>
          No hay solicitudes pendientes.
        </span>
      ) : (
        <>
          <header className={styles["request-header"]}>
            <h2 className={styles["request-title"]}>Solicitudes</h2>
            <div className={`${shared["info-chip"]}${items.length === 0 ? ` ${shared["info-chip--muted"]}` : ""} ${styles["request-list__info"]}`}>
              <span className={shared["info-chip__count"]}>
                {items.length}
              </span>
              <span>
                Pendientes
              </span>
            </div>
          </header>
          <ul className={styles["request-list__items"]}>
            {items.map((staff) => {
              const id = staff.id_staff;

              return (
                <li key={id} className={styles["request-item"]}>
                  <LaboranteIdentity
                    email={staff.user_email}
                    name={staff.user_name}
                    lastname={staff.user_lastname}
                    rut={staff.rut}
                    degree={staff.degree?.degree_name}
                  />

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
                      className={`${styles["request-item__button"]} ${shared["btn-danger"]}`}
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
