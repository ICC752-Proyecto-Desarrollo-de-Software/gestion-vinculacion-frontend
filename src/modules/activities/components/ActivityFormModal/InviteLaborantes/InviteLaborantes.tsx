"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import { AcademicFilterGroup } from "./AcademicFilterGroup/AcademicFilterGroup";
import { LaboranteList } from "@/modules/student-staff/components/LaboranteList/LaboranteList";
import {
  SearchDropdown,
  type SearchFilterOption,
} from "@/components/ui/SearchDropdown/SearchDropdown";
import { useAcademicSelection } from "../hooks/useAcademicSelection";
import { useAcademicCatalog } from "@/modules/academics/hooks/useAcademicCatalog";
import { useStaffAvailability } from "@/modules/student-staff/hooks/useStaffAvailability";
import { useStaffComments } from "@/modules/student-staff/hooks/useStaffComments";
import { getCurrentAcademicPeriod } from "@/modules/student-staff/lib/period";
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import type { InvitedTarget } from "@/modules/invitations/api";

import styles from "./InviteLaborantes.module.css";
import shared from "@/styles/shared.module.css";

interface InviteLaborantesProps {
  startDateTime?: string;
  endDateTime?: string;
  /**
   * Laborantes marcados como invitados. Es estado controlado por el padre
   * (`ActivityForm`): si viviera aquí se perdería al cambiar de paso del
   * formulario y no llegaría al `onSubmit`.
   */
  invited: InvitedTarget[];
  /** Notifica cambios en la selección (agregar/quitar invitados). */
  onInvitedChange: (next: InvitedTarget[]) => void;
  /**
   * Correos que no deben ofrecerse en la lista (p. ej. laborantes ya
   * asignados a la actividad). El alta de actividad no lo pasa (default
   * vacío); la invitación desde el detalle lo toma de `activity.attendees`
   * unido a las invitaciones aceptadas.
   */
  excludeEmails?: string[];
  /**
   * Correos con invitación pendiente en la actividad: no se ofrecen en el
   * dropdown y se muestran en la sección «Invitados» como solo lectura
   * (tag «Pendiente», sin opción de quitar). Default vacío.
   */
  disabledEmails?: string[];
}

type AvailabilityFilter = "all" | "available";

const AVAILABILITY_FILTERS: readonly SearchFilterOption<AvailabilityFilter>[] = [
  { value: "all", label: "Todos" },
  { value: "available", label: "Sin clases" },
];

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

export default function InviteLaborantes({
  startDateTime,
  endDateTime,
  invited,
  onInvitedChange,
  excludeEmails,
  disabledEmails,
}: InviteLaborantesProps) {
  const { user } = useAuth();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filtersPanelId = useId();

  const [query, setQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [laborantes, setLaborantes] = useState<StaffProfileResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  /** Correos ya marcados como invitados (vista rápida de la lista). */
  const selected = useMemo(
    () => invited.map((target) => target.email),
    [invited],
  );

  const {
    faculties: catalogFaculties,
    degrees: catalogDegrees,
    loading: catalogLoading,
    error: catalogError,
  } = useAcademicCatalog();

  const {
    busyStaffIds,
    loading: busyLoading,
    error: busyError,
  } = useStaffAvailability({
    laborantes,
    startDateTime,
    endDateTime,
  });

  const [selectedFacultyIdsState, setSelectedFacultyIds] = useState<number[]>([]);
  const [selectedDegreeIdsState, setSelectedDegreeIds] = useState<number[]>([]);
  const [facultiesCollapsed, setFacultiesCollapsed] = useState(true);
  const [degreesCollapsed, setDegreesCollapsed] = useState(true);

  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!user) {
      setLaborantes([]);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const all = await studentStaffApi.getAllStaff(user, ["aprobado"]);
      setLaborantes(all.filter((l) => l.status === "aprobado"));
    } catch (err: unknown) {
      console.error("Error al cargar laborantes:", err);
      setLaborantes([]);
      setLoadError("No se pudieron cargar los laborantes.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      void load();
    }
  }, [load]);

  const {
    allFacultyIds,
    selectedFacultyIds,
    selectedDegreeIds,
    degreeOptions,
    facultyCount,
    degreeCount,
    toggleFaculty,
    toggleAllFaculties,
    toggleDegree,
    toggleAllDegrees,
  } = useAcademicSelection({
    faculties: catalogFaculties,
    degrees: catalogDegrees,
    selectedFacultyIds: selectedFacultyIdsState,
    selectedDegreeIds: selectedDegreeIdsState,
    onFacultyIdsChange: setSelectedFacultyIds,
    onDegreeIdsChange: setSelectedDegreeIds,
  });

  const activeAcademicFiltersCount =
    selectedFacultyIds.length + selectedDegreeIds.length;

  const academicFiltered = useMemo(() => {
    const selectedDegrees =
      selectedDegreeIds.length === 0
        ? degreeOptions.map((degree) => degree.id_degree)
        : selectedDegreeIds.filter((degreeId) =>
            degreeOptions.some((degree) => degree.id_degree === degreeId),
          );

    const activeFacultyIds =
      selectedFacultyIds.length === 0 ? allFacultyIds : selectedFacultyIds;

    return laborantes.filter((laborante) => {
      const degree = laborante.degree;
      if (!degree) {
        return activeFacultyIds.length === 0 && selectedDegrees.length === 0;
      }

      const degreeMatch = catalogDegrees.find(
        (item) => item.id_degree === degree.id_degree,
      );
      const facultyId = degreeMatch?.id_faculty;

      if (
        activeFacultyIds.length > 0 &&
        facultyId !== undefined &&
        !activeFacultyIds.includes(facultyId)
      ) {
        return false;
      }

      if (
        selectedDegreeIds.length > 0 &&
        !selectedDegreeIds.includes(degree.id_degree)
      ) {
        return false;
      }

      if (
        selectedDegreeIds.length === 0 &&
        selectedFacultyIds.length > 0 &&
        facultyId !== undefined
      ) {
        return activeFacultyIds.includes(facultyId);
      }

      return true;
    });
  }, [
    allFacultyIds,
    catalogDegrees,
    degreeOptions,
    laborantes,
    selectedDegreeIds,
    selectedFacultyIds,
  ]);

  const matches = useMemo(() => {
    const q = normalize(query.trim());
    let base = academicFiltered;

    if (availabilityFilter === "available") {
      base = base.filter((laborante) => {
        if (typeof laborante.id_staff !== "number") return false;
        return !busyStaffIds.has(laborante.id_staff);
      });
    }

    if (!q) return base;

    return base.filter((l) =>
      normalize(
        `${l.user_name ?? ""} ${l.user_lastname ?? ""} ${l.user_email}`,
      ).includes(q),
    );
  }, [academicFiltered, availabilityFilter, busyStaffIds, query]);

  /**
   * Correos que ya participan en la actividad (no se ofrecen) o que ya
   * tienen invitación pendiente: se excluyen del dropdown. Los pendientes
   * se ofrecen en su lugar en la sección «Invitados» (ver
   * `alreadyInvitedItems`). Se comparan en minúsculas: `activity.attendees`
   * puede mezclar mayúsculas según el origen (Calendar) y el correo del
   * perfil.
   */
  const excluded = useMemo(
    () =>
      new Set(
        [...(excludeEmails ?? []), ...(disabledEmails ?? [])].map((email) =>
          email.toLowerCase(),
        ),
      ),
    [excludeEmails, disabledEmails],
  );

  const filtered = useMemo(
    () =>
      matches.filter(
        (laborante) =>
          !selected.includes(laborante.user_email) &&
          !excluded.has(laborante.user_email.toLowerCase()),
      ),
    [matches, selected, excluded],
  );

  const invitedHidden = matches.length - filtered.length;

  const listEmptyMessage =
    laborantes.length > 0 && filtered.length === 0 && invitedHidden > 0
      ? "Todos los laborantes que coinciden ya están invitados."
      : null;

  /**
   * Laborantes con invitación pendiente en la actividad (ya invitados):
   * se listan en «Invitados» como solo lectura, sin opción de quitar (la
   * invitación sigue viva; quitarlos de aquí no la cancela). El nombre se
   * resuelve con el mismo mapa de perfiles que la selección actual.
   */
  const alreadyInvitedItems = useMemo(() => {
    const byEmail = new Map(laborantes.map((l) => [l.user_email, l]));
    return (disabledEmails ?? []).map(
      (email) =>
        byEmail.get(email) ?? ({ user_email: email } as StaffProfileResponse),
    );
  }, [laborantes, disabledEmails]);

  const selectedItems = useMemo(() => {
    const byEmail = new Map(laborantes.map((l) => [l.user_email, l]));
    return invited.map(
      (target) =>
        byEmail.get(target.email) ?? ({ user_email: target.email } as StaffProfileResponse),
    );
  }, [laborantes, invited]);

  const toggleLaborante = (email: string, checked: boolean) => {
    const found = laborantes.find((l) => l.user_email === email)?.id_staff;
    const staffId = typeof found === "number" ? found : undefined;
    onInvitedChange(
      checked
        ? [...invited, { email, staffId }]
        : invited.filter((target) => target.email !== email),
    );
    if (checked) searchInputRef.current?.focus();
  };

  const removeLaborante = (email: string) => {
    onInvitedChange(invited.filter((target) => target.email !== email));
  };

  const activePeriod = useMemo(() => getCurrentAcademicPeriod(), []);

  const staffIds = useMemo(
    () =>
      laborantes
        .map((laborante) => laborante.id_staff)
        .filter((id): id is number => typeof id === "number"),
    [laborantes],
  );

  const {
    commentsByStaff,
    loading: commentsLoading,
    error: commentsError,
  } = useStaffComments({
    staffIds,
    year: activePeriod.year,
    semester: activePeriod.semester,
  });

  const getStaffComment = (laborante: StaffProfileResponse) => {
    if (typeof laborante.id_staff !== "number") return null;
    const comment = commentsByStaff.get(laborante.id_staff);
    return comment && comment.trim() ? comment : null;
  };

  const isBusy = (laborante: StaffProfileResponse) => {
    return (
      typeof laborante.id_staff === "number" &&
      busyStaffIds.has(laborante.id_staff)
    );
  };

  return (
    <fieldset className={shared.field}>
      <div className={styles["inv__panel"]}>
        <div className={styles["inv__search-row"]}>
          <div className={styles["inv__search-field"]}>
            <SearchDropdown<AvailabilityFilter>
              inputRef={searchInputRef}
              query={query}
              onQueryChange={setQuery}
              placeholder="Buscar laborante…"
              ariaLabel="Buscar laborante"
              filters={AVAILABILITY_FILTERS}
              activeFilter={availabilityFilter}
              onFilterChange={setAvailabilityFilter}
              filtersAriaLabel="Filtrar por disponibilidad"
              onBackspaceEmpty={() => {
                if (selected.length > 0) {
                  removeLaborante(selected[selected.length - 1]!);
                }
              }}
            >
              {busyError && (
                <p className={styles["inv__hint"]} role="alert">
                  {busyError}
                </p>
              )}

              {commentsError && (
                <p className={styles["inv__hint"]} role="alert">
                  {commentsError}
                </p>
              )}

              {commentsLoading && !busyLoading && (
                <p className={styles["inv__hint"]}>Cargando comentarios…</p>
              )}

              <LaboranteList
                loading={loading}
                error={loadError}
                filtered={filtered}
                selected={selected}
                onToggleLaborante={toggleLaborante}
                onIsBusy={isBusy}
                onGetComment={getStaffComment}
                laborantesLength={laborantes.length}
                emptyMessage={listEmptyMessage}
              />
            </SearchDropdown>
          </div>

          <button
            type="button"
            className={`${styles["inv__filter-toggle"]} ${
              showFilters || activeAcademicFiltersCount > 0
                ? styles["inv__filter-toggle--active"]
                : ""
            }`}
            aria-expanded={showFilters}
            aria-controls={filtersPanelId}
            aria-label="Mostrar u ocultar filtros académicos"
            title="Filtros por facultad y carrera"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
          </button>
        </div>

        {showFilters && (
          <div id={filtersPanelId} className={styles["inv__filters"]}>
            <AcademicFilterGroup
              title="Facultades"
              count={facultyCount}
              collapsed={facultiesCollapsed}
              onToggle={() => setFacultiesCollapsed((prev) => !prev)}
              allChecked={selectedFacultyIds.length === 0}
              onToggleAll={toggleAllFaculties}
              loading={catalogLoading}
              error={catalogError}
              options={catalogFaculties.map((faculty) => ({
                id: faculty.id_faculty,
                label: faculty.faculty_name,
              }))}
              selectedIds={selectedFacultyIds}
              onToggleOption={toggleFaculty}
              emptyMessage="No hay facultades disponibles."
            />

            <AcademicFilterGroup
              title="Carreras"
              count={degreeCount}
              collapsed={degreesCollapsed}
              onToggle={() => setDegreesCollapsed((prev) => !prev)}
              allChecked={selectedDegreeIds.length === 0}
              onToggleAll={toggleAllDegrees}
              loading={catalogLoading}
              error={catalogError}
              options={degreeOptions.map((degree) => ({
                id: degree.id_degree,
                label: degree.degree_name,
              }))}
              selectedIds={selectedDegreeIds}
              onToggleOption={toggleDegree}
              emptyMessage="Selecciona una facultad para ver carreras."
            />
          </div>
        )}

        <div className={styles["inv__invitados"]}>
          <span className={styles["inv__invitados-title"]}>Invitados</span>

          {alreadyInvitedItems.length === 0 && selectedItems.length === 0 ? (
            <p className={styles.inv__hint}>Ningún laborante invitado aún.</p>
          ) : (
            <ul className={styles["inv__invitados-list"]}>
              {/* Ya invitados (invitación pendiente): solo lectura, sin X —
                  quitarlos de aquí no cancela la invitación existente. */}
              {alreadyInvitedItems.map((laborante) => (
                <li
                  key={`pending-${laborante.user_email}`}
                  className={styles["inv__invitados-item"]}
                >
                  <LaboranteIdentity
                    email={laborante.user_email}
                    name={laborante.user_name}
                    lastname={laborante.user_lastname}
                    badge={
                      <span className={styles["inv__invitados-pending"]}>
                        Pendiente
                      </span>
                    }
                  />
                </li>
              ))}

              {/* Selección actual de esta sesión: removible. */}
              {selectedItems.map((laborante) => (
                <li
                  key={laborante.user_email}
                  className={styles["inv__invitados-item"]}
                >
                  <LaboranteIdentity
                    email={laborante.user_email}
                    name={laborante.user_name}
                    lastname={laborante.user_lastname}
                  />
                  <button
                    type="button"
                    className={styles["inv__invitados-remove"]}
                    aria-label={`Quitar a ${displayName(laborante)}`}
                    onClick={() => removeLaborante(laborante.user_email)}
                  >
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </fieldset>
  );
}
