"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import LaboranteRequestList from "@/modules/student-staff/components/LaboranteRequestList/LaboranteRequestList";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import LaboranteSheet from "@/modules/student-staff/components/LaboranteSheet/LaboranteSheet";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Filtros de sección de la página (espejo de `CoordinadorInvitations`). */
type FilterType = "todas" | "solicitudes" | "laborantes";

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "solicitudes", label: "Solicitudes" },
  { id: "laborantes", label: "Laborantes" },
];

export default function LaborantesPage() {
  const { user } = useAuth();

  // Filtro de sección: Todas = solicitudes + laborantes activos.
  const [filter, setFilter] = useState<FilterType>("todas");

  // Se incrementa al aprobar una solicitud: fuerza el refetch del listado
  // de laborantes para que el nuevo aparezca sin recargar.
  const [listVersion, setListVersion] = useState(0);

  const [items, setItems] = useState<StaffProfileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Conteo de solicitudes pendientes, notificado por `LaboranteRequestList`
  // (necesario aunque la sección esté oculta por el filtro). Callback
  // estable: `setState` con el mismo valor no dispara re-render, así que no
  // hay ciclo con el `useEffect` que lo invoca.
  const [requestsCount, setRequestsCount] = useState(0);
  const handleRequestsCount = useCallback((count: number) => {
    setRequestsCount(count);
  }, []);

  // Perfil abierto en el side sheet (`null` = cerrado).
  const [selectedStaff, setSelectedStaff] =
    useState<StaffProfileResponse | null>(null);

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

  const counts: Record<FilterType, number> = {
    todas: requestsCount + items.length,
    solicitudes: requestsCount,
    laborantes: items.length,
  };

  const mostrarSolicitudes = filter === "todas" || filter === "solicitudes";
  const mostrarLaborantes = filter === "todas" || filter === "laborantes";

  return (
    <div>
      <header className={styles.header}>
        <h1 className={shared["page__title"]}>Laborantes</h1>

        {/* Filtros por sección (espejo de CoordinadorInvitations) */}
        <div className={styles.filters}>
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              className={`${styles.filter} ${
                filter === id ? styles["filter--active"] : ""
              }`}
              onClick={() => setFilter(id)}
            >
              {label} ({counts[id]})
            </button>
          ))}
        </div>
      </header>

      <div className={styles.sections}>
        {mostrarSolicitudes && (
          <LaboranteRequestList
            onApproved={() => setListVersion((version) => version + 1)}
            onCountChange={handleRequestsCount}
          />
        )}

        {mostrarLaborantes && (
          <section
            className={`${shared.card} ${styles.directory}`}
            aria-label="Listado de laborantes"
          >
            <header className={styles["directory__header"]}>
              <h2 className={styles["directory__title"]}>Laborantes activos</h2>

              <div className={`${shared["info-chip"]}${items.length === 0 ? ` ${shared["info-chip--muted"]}` : ""}`}>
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
                      onNameClick={() => setSelectedStaff(staff)}
                    />
                  </li>
                );
              })}
            </ul>
            )}
          </section>
        )}
      </div>

      {/* Ficha del laborante seleccionado (side sheet) */}
      <LaboranteSheet
        staff={selectedStaff}
        onClose={() => setSelectedStaff(null)}
      />
    </div>
  );
}
