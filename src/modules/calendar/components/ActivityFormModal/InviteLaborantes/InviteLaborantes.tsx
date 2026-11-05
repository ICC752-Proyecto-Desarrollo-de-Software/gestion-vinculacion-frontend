"use client";

/**
 * Selector «Invitar laborantes» para el formulario de nueva actividad.
 *
 * UI pura (Fase 1): la selección vive en estado local del componente y **no**
 * se envía al backend; `ActivityForm.onSubmit` sigue firmando
 * `(Activity, call?)`. Al cerrar el modal el form se remonta y todo se
 * descarta.
 *
 * Estados (según el spec):
 *  - Cerrado (default): solo la fila «Invita a la actividad», sin ícono.
 *  - Abierto: ícono `ChevronUp` (solo sirve para colapsar), una caja
 *    tipo Gmail que agrupa chips + buscador, y lista scrolleable con un
 *    checkbox por laborante.
 *  - Abierto con selección: los chips con `X` para quitar viven **dentro**
 *    de la caja del buscador; envuelven en horizontal y crecen en vertical
 *    (`flex-wrap`). Backspace con el campo vacío quita el último chip.
 *
 * Datos: `studentStaffApi.getAllStaff(user, ["aprobado"])` (solo
 * laborantes aprobados). Si no hay sesión o la llamada falla, cae a un
 * array mock local para no romper la UI. La carga es perezosa: ocurre en
 * el primer expand, no al abrir el modal.
 *
 * No renderiza `<form>`: se usa dentro de uno (ActivityForm), por lo que
 * todos los controles son `type="button"` / inputs nativos.
 */

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ChevronUp, X } from "lucide-react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { academicApi, type Degree, type Faculty } from "@/modules/academics/api";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./InviteLaborantes.module.css";
import shared from "@/styles/shared.module.css";

interface InviteLaborantesProps {
  startDateTime?: string;
  endDateTime?: string;
}

/**
 * Laborantes de respaldo cuando no hay sesión o el backend falla.
 * Solo para que el dropdown no quede vacío en desarrollo.
 */
const MOCK_LABORANTES: StaffProfileResponse[] = [
  { id_staff: 1, user_email: "camila.rojas@ufromail.cl", user_name: "Camila", user_lastname: "Rojas", status: "aprobado" },
  { id_staff: 2, user_email: "diego.muñoz@ufromail.cl", user_name: "Diego", user_lastname: "Muñoz", status: "aprobado" },
  { id_staff: 3, user_email: "fernanda.soto@ufromail.cl", user_name: "Fernanda", user_lastname: "Soto", status: "aprobado" },
  { id_staff: 4, user_email: "ignacio.perez@ufromail.cl", user_name: "Ignacio", user_lastname: "Pérez", status: "aprobado" },
  { id_staff: 5, user_email: "macarena.rios@ufromail.cl", user_name: "Macarena", user_lastname: "Ríos", status: "aprobado" },
  { id_staff: 6, user_email: "rodrigo.fuentes@ufromail.cl", user_name: "Rodrigo", user_lastname: "Fuentes", status: "aprobado" },
  { id_staff: 7, user_email: "sofia.herrera@ufromail.cl", user_name: "Sofía", user_lastname: "Herrera", status: "aprobado" },
  { id_staff: 8, user_email: "valentina.castro@ufromail.cl", user_name: "Valentina", user_lastname: "Castro", status: "aprobado" },
];

/** Nombre completo; si el backend no lo trae, usa el email. */
function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

/** Sin acentos ni mayúsculas, para comparar la búsqueda. */
function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function InviteLaborantes({ startDateTime, endDateTime }: InviteLaborantesProps) {
  const { user } = useAuth();
  const panelId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  /** `user_email` de los tildados (identificador único del catálogo). */
  const [selected, setSelected] = useState<string[]>([]);
  const [laborantes, setLaborantes] = useState<StaffProfileResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [degrees, setDegrees] = useState<Degree[]>([]);
  const [selectedFacultyIds, setSelectedFacultyIds] = useState<number[]>([]);
  const [selectedDegreeIds, setSelectedDegreeIds] = useState<number[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [facultiesCollapsed, setFacultiesCollapsed] = useState(true);
  const [degreesCollapsed, setDegreesCollapsed] = useState(true);
  const [busyOnly, setBusyOnly] = useState(false);
  const [busyStaffIds, setBusyStaffIds] = useState<Set<number>>(new Set());
  const [busyLoading, setBusyLoading] = useState(false);
  const [busyError, setBusyError] = useState<string | null>(null);

  /** Evita recargar si la respuesta vino vacía (el efecto no debe repetir). */
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!user) {
      setLaborantes(MOCK_LABORANTES);
      return;
    }
    setLoading(true);
    try {
      const all = await studentStaffApi.getAllStaff(user, ["aprobado"]);
      // Defensa extra: nunca mostrar perfiles no aprobados.
      setLaborantes(all.filter((l) => l.status === "aprobado"));
    } catch (err: unknown) {
      console.error("Error al cargar laborantes:", err);
      setLaborantes(MOCK_LABORANTES);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadCatalog = useCallback(async () => {
    if (!user) {
      setFaculties([]);
      setDegrees([]);
      return;
    }

    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [facultyList, degreeList] = await Promise.all([
        academicApi.listFaculties(user),
        academicApi.listDegrees(user),
      ]);
      setFaculties(facultyList);
      setDegrees(degreeList);
    } catch (err: unknown) {
      console.error("Error al cargar catálogo académico:", err);
      setCatalogError(
        err instanceof Error ? err.message : "No se pudieron cargar las facultades y carreras.",
      );
    } finally {
      setCatalogLoading(false);
    }
  }, [user]);

  // Carga perezosa: al primer expand.
  useEffect(() => {
    if (!open) return;
    if (!loadedRef.current) {
      loadedRef.current = true;
      void load();
      void loadCatalog();
    }
  }, [open, load, loadCatalog]);

  useEffect(() => {
    if (!open || !user || !startDateTime || !endDateTime) {
      setBusyStaffIds(new Set());
      return;
    }

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      setBusyStaffIds(new Set());
      return;
    }

    const staffIds = laborantes
      .map((staff) => staff.id_staff)
      .filter((id): id is number => typeof id === "number");

    if (staffIds.length === 0) {
      setBusyStaffIds(new Set());
      return;
    }

    let cancelled = false;
    setBusyLoading(true);
    setBusyError(null);

    void studentStaffApi
      .checkStaffAvailability(user, {
        start_datetime: startDateTime,
        end_datetime: endDateTime,
        staff_ids: staffIds,
      })
      .then((response) => {
        if (cancelled) return;
        const nextBusy = new Set<number>();
        for (const result of response.results) {
          if (result.busy && typeof result.id_staff === "number") {
            nextBusy.add(result.id_staff);
          }
        }
        setBusyStaffIds(nextBusy);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Error al consultar disponibilidad:", err);
        setBusyError(
          err instanceof Error ? err.message : "No se pudo verificar la ocupación de los laborantes.",
        );
        setBusyStaffIds(new Set());
      })
      .finally(() => {
        if (!cancelled) setBusyLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [endDateTime, laborantes, open, startDateTime, user]);

  const allFacultyIds = useMemo(
    () => faculties.map((faculty) => faculty.id_faculty),
    [faculties],
  );

  const filteredFacultyIds = useMemo(
    () => (selectedFacultyIds.length === 0 ? allFacultyIds : selectedFacultyIds),
    [allFacultyIds, selectedFacultyIds],
  );

  const degreeOptions = useMemo(
    () => degrees.filter((degree) => filteredFacultyIds.includes(degree.id_faculty)),
    [degrees, filteredFacultyIds],
  );

  const selectedDegreeSet = useMemo(() => new Set(selectedDegreeIds), [selectedDegreeIds]);

  const toggleFaculty = (facultyId: number, checked: boolean) => {
    const nextFacultyIds =
      selectedFacultyIds.length === 0
        ? allFacultyIds.filter((id) => id !== facultyId)
        : checked
          ? [...selectedFacultyIds, facultyId]
          : selectedFacultyIds.filter((id) => id !== facultyId);

    setSelectedFacultyIds(nextFacultyIds);
    setSelectedDegreeIds((prev) =>
      prev.filter((degreeId) => {
        const degree = degrees.find((item) => item.id_degree === degreeId);
        if (!degree) return false;
        const validFacultyIds = nextFacultyIds.length === 0 ? allFacultyIds : nextFacultyIds;
        return validFacultyIds.includes(degree.id_faculty);
      }),
    );
  };

  const toggleAllFaculties = (checked: boolean) => {
    if (!checked) return;
    setSelectedFacultyIds([]);
    setSelectedDegreeIds([]);
  };

  const toggleDegree = (degreeId: number, checked: boolean) => {
    const nextDegreeIds =
      selectedDegreeIds.length === 0
        ? degreeOptions.map((degree) => degree.id_degree).filter((id) => id !== degreeId)
        : checked
          ? [...selectedDegreeIds, degreeId]
          : selectedDegreeIds.filter((id) => id !== degreeId);

    setSelectedDegreeIds(nextDegreeIds);
  };

  const toggleAllDegrees = (checked: boolean) => {
    if (!checked) return;
    setSelectedDegreeIds([]);
  };

  const academicFiltered = useMemo(() => {
    const selectedDegrees =
      selectedDegreeIds.length === 0
        ? degreeOptions.map((degree) => degree.id_degree)
        : selectedDegreeIds.filter((degreeId) => degreeOptions.some((degree) => degree.id_degree === degreeId));

    const activeFacultyIds = selectedFacultyIds.length === 0 ? allFacultyIds : selectedFacultyIds;

    return laborantes.filter((laborante) => {
      const degree = laborante.degree;
      if (!degree) {
        return activeFacultyIds.length === 0 && selectedDegrees.length === 0;
      }

      const degreeMatch = degrees.find((item) => item.id_degree === degree.id_degree);
      const facultyId = degreeMatch?.id_faculty;

      if (activeFacultyIds.length > 0 && facultyId !== undefined && !activeFacultyIds.includes(facultyId)) {
        return false;
      }

      if (selectedDegreeIds.length > 0 && !selectedDegreeIds.includes(degree.id_degree)) {
        return false;
      }

      if (selectedDegreeIds.length === 0 && selectedFacultyIds.length > 0 && facultyId !== undefined) {
        return activeFacultyIds.includes(facultyId);
      }

      return true;
    });
  }, [allFacultyIds, degreeOptions, degrees, laborantes, selectedDegreeIds, selectedFacultyIds]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    let base = academicFiltered;

    if (busyOnly) {
      base = base.filter((laborante) => {
        if (typeof laborante.id_staff !== "number") return false;
        return !busyStaffIds.has(laborante.id_staff);
      });
    }

    if (!q) return base;
    return base.filter((l) =>
      normalize(`${l.user_name ?? ""} ${l.user_lastname ?? ""} ${l.user_email}`).includes(q),
    );
  }, [academicFiltered, busyOnly, busyStaffIds, query]);

  /** Chips en orden de selección (los que ya no están en el catálogo usan el email). */
  const selectedItems = useMemo(() => {
    const byEmail = new Map(laborantes.map((l) => [l.user_email, l]));
    return selected.map((email) => byEmail.get(email) ?? ({ user_email: email } as StaffProfileResponse));
  }, [laborantes, selected]);

  const toggleLaborante = (email: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, email] : prev.filter((e) => e !== email)));
  };

  const removeLaborante = (email: string) => {
    setSelected((prev) => prev.filter((e) => e !== email));
  };

  const inputRef = useRef<HTMLInputElement>(null);

  /** El clic en cualquier hueco de la caja (incluido a la derecha) enfoca. */
  const focusInput = () => inputRef.current?.focus();

  /** Backspace con el campo vacío → quita el último chip (comportamiento Gmail). */
  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Backspace" || query !== "" || selected.length === 0) return;
    e.preventDefault();
    removeLaborante(selected[selected.length - 1]!);
  };

  const facultyCount = useMemo(() => {
    if (selectedFacultyIds.length === 0) return faculties.length;
    return faculties.filter((faculty) => selectedFacultyIds.includes(faculty.id_faculty)).length;
  }, [faculties, selectedFacultyIds]);

  const degreeCount = useMemo(() => {
    if (selectedDegreeIds.length === 0) return degrees.length;
    return degrees.filter((degree) => selectedDegreeIds.includes(degree.id_degree)).length;
  }, [degrees, selectedDegreeIds]);

  const isBusy = (laborante: StaffProfileResponse) => {
    return typeof laborante.id_staff === "number" && busyStaffIds.has(laborante.id_staff);
  };

  return (
    <fieldset className={shared.field}>
      <legend className={shared["field__label"]}>Invitar laborantes</legend>

      {/* Fila-colapsador: en estado cerrado no muestra ícono (spec). */}
      <button
        type="button"
        className={styles.inv__header}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>Invita a la actividad</span>
        {open && <ChevronUp size={15} aria-hidden className={styles.inv__chevron} />}
      </button>

      {open && (
        <div id={panelId} className={styles.inv__panel}>
          <div className={styles.inv__busyRow}>
            <label className={styles.inv__busyToggle}>
              <input
                type="checkbox"
                checked={busyOnly}
                onChange={(e) => setBusyOnly(e.target.checked)}
                disabled={!startDateTime || !endDateTime || busyLoading}
              />
              <span>Solo disponibles</span>
            </label>
            {busyLoading && <span className={styles.inv__hint}>Verificando ocupación…</span>}
          </div>
          {busyError && <p className={styles.inv__hint} role="alert">{busyError}</p>}

          {/* Caja tipo Gmail: chips + buscador en el mismo contenedor. */}
          <div className={styles.inv__box} onClick={focusInput}>
            {selectedItems.map((laborante) => (
              <span key={laborante.user_email} className={styles.inv__chip}>
                <span className={styles.inv__chipLabel}>{displayName(laborante)}</span>
                <button
                  type="button"
                  className={styles.inv__chipRemove}
                  aria-label={`Quitar a ${displayName(laborante)}`}
                  onClick={() => removeLaborante(laborante.user_email)}
                >
                  <X size={12} aria-hidden />
                </button>
              </span>
            ))}
            <input
              ref={inputRef}
              type="search"
              className={styles.inv__input}
              placeholder="Buscar laborante…"
              aria-label="Buscar laborante"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
            />
          </div>

          <div className={styles.inv__filters}>
            <div className={styles.inv__filterGroup}>
              <div className={styles.inv__filterHeader}>
                <button
                  type="button"
                  className={styles.inv__filterToggle}
                  aria-expanded={!facultiesCollapsed}
                  onClick={() => setFacultiesCollapsed((prev) => !prev)}
                >
                  <span>Facultades</span>
                  <span className={styles.inv__filterCount}>({facultyCount})</span>
                </button>
                <label className={styles.inv__filterAll}>
                  <input
                    type="checkbox"
                    checked={selectedFacultyIds.length === 0}
                    onChange={(e) => toggleAllFaculties(e.target.checked)}
                  />
                  <span>Todas</span>
                </label>
              </div>
              {!facultiesCollapsed && (
                <div className={styles.inv__filterList}>
                  {catalogLoading && <p className={styles.inv__hint}>Cargando facultades…</p>}
                  {!catalogLoading && catalogError && (
                    <p className={styles.inv__hint} role="alert">
                      {catalogError}
                    </p>
                  )}
                  {!catalogLoading && !catalogError && faculties.length === 0 && (
                    <p className={styles.inv__hint}>No hay facultades disponibles.</p>
                  )}
                  {!catalogLoading && !catalogError &&
                    faculties.map((faculty) => (
                      <label key={faculty.id_faculty} className={styles.inv__filterItem}>
                        <input
                          type="checkbox"
                          checked={selectedFacultyIds.length === 0 || selectedFacultyIds.includes(faculty.id_faculty)}
                          onChange={(e) => toggleFaculty(faculty.id_faculty, e.target.checked)}
                        />
                        <span>{faculty.faculty_name}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>

            <div className={styles.inv__filterGroup}>
              <div className={styles.inv__filterHeader}>
                <button
                  type="button"
                  className={styles.inv__filterToggle}
                  aria-expanded={!degreesCollapsed}
                  onClick={() => setDegreesCollapsed((prev) => !prev)}
                >
                  <span>Carreras</span>
                  <span className={styles.inv__filterCount}>({degreeCount})</span>
                </button>
                <label className={styles.inv__filterAll}>
                  <input
                    type="checkbox"
                    checked={selectedDegreeIds.length === 0}
                    onChange={(e) => toggleAllDegrees(e.target.checked)}
                  />
                  <span>Todas</span>
                </label>
              </div>
              {!degreesCollapsed && (
                <div className={styles.inv__filterList}>
                  {catalogLoading && <p className={styles.inv__hint}>Cargando carreras…</p>}
                  {!catalogLoading && catalogError && (
                    <p className={styles.inv__hint} role="alert">
                      {catalogError}
                    </p>
                  )}
                  {!catalogLoading && !catalogError && degreeOptions.length === 0 && (
                    <p className={styles.inv__hint}>Selecciona una facultad para ver carreras.</p>
                  )}
                  {!catalogLoading && !catalogError &&
                    degreeOptions.map((degree) => (
                      <label key={degree.id_degree} className={styles.inv__filterItem}>
                        <input
                          type="checkbox"
                          checked={selectedDegreeIds.length === 0 || selectedDegreeSet.has(degree.id_degree)}
                          onChange={(e) => toggleDegree(degree.id_degree, e.target.checked)}
                        />
                        <span>{degree.degree_name}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.inv__list} role="group" aria-label="Laborantes disponibles">
            {loading && <p className={styles.inv__hint}>Cargando laborantes…</p>}

            {!loading && filtered.length === 0 && (
              <p className={styles.inv__hint}>
                {laborantes.length === 0
                  ? "No hay laborantes aprobados disponibles."
                  : "Ningún laborante coincide con la búsqueda o los filtros seleccionados."}
              </p>
            )}

            {!loading &&
              filtered.map((laborante) => (
                <label key={laborante.user_email} className={styles.inv__item}>
                  <input
                    type="checkbox"
                    checked={selected.includes(laborante.user_email)}
                    onChange={(e) => toggleLaborante(laborante.user_email, e.target.checked)}
                  />
                  <span className={styles.inv__itemText}>
                    <span className={styles.inv__itemName}>{displayName(laborante)}</span>
                    <span className={styles.inv__itemMeta}>
                      <span className={styles.inv__itemEmail}>{laborante.user_email}</span>
                      {isBusy(laborante) && <span className={styles.inv__busyTag}>Ocupado</span>}
                    </span>
                  </span>
                </label>
              ))}
          </div>
        </div>
      )}
    </fieldset>
  );
}
