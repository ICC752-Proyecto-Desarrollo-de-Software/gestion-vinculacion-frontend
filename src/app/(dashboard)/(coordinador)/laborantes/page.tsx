"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import LaboranteRequestList from "@/modules/student-staff/components/LaboranteRequestList/LaboranteRequestList";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

export default function LaborantesPage() {
  const { user } = useAuth();

  // Se incrementa al aprobar una solicitud: fuerza el refetch del listado
  // de laborantes para que el nuevo aparezca sin recargar.
  const [listVersion, setListVersion] = useState(0);

  const [items, setItems] = useState<StaffProfileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const fetchApprovedStaff = async () => {
      try {
        setIsLoading(true);
        const approvedStaff = await studentStaffApi.getAllStaff(user, ["aprobado"]);
        if (!cancelled) setItems(approvedStaff);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error al cargar los laborantes");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchApprovedStaff();

    return () => {
      cancelled = true;
    };
  }, [user, listVersion]);

  return (
    <div>
      <h1 className={`${styles.title} ${shared["page__title"]}`}>Laborantes</h1>

      <LaboranteRequestList
        onApproved={() => setListVersion((version) => version + 1)}
      />

      <section
        className={`${shared.card} ${styles.directory}`}
        aria-label="Listado de laborantes"
      >
        <header className={styles["directory__header"]}>
          <h2 className={styles["directory__title"]}>Laborantes activos</h2>

          <div className={shared["info-chip"]}>
            <span className={shared["info-chip__count"]}>
              {items.length}
            </span>
            <span>Registrados</span>
          </div>
        </header>

        {error && (
          <p className={`${shared["info-chip"]} ${shared["info-chip--muted"]}`}>
            {error}
          </p>
        )}
        {isLoading ? (
          <p className={`${shared["info-chip"]} ${shared["info-chip--muted"]}`}>
            Cargando laborantes…
          </p>
        ) : (
          <ul className={styles["staff-list__items"]}>
          {items.map((staff) => {
            const id = staff.id_staff;
              
            return (
              <li key={id} className={styles["staff-item"]}>
                <LaboranteIdentity
                  email={staff.user_email}
                  name={staff.user_name}
                  lastname={staff.user_lastname}
                  rut={staff.rut}
                  degree={staff.degree?.degree_name}
                  onNameClick={() => console.log(staff)}
                />
              </li>
            );
          })}
        </ul>
        )}
      </section>
    </div>
  );
}
