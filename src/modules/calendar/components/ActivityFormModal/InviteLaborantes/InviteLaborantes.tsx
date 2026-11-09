"use client";

/**
 * Selector «Invitar laborantes» para el formulario de nueva actividad.
 *
 * La selección vive en estado local del componente y no se envía al backend;
 * `ActivityForm.onSubmit` sigue firmando `(Activity, call?)`.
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
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import { AcademicFilterGroup } from "./AcademicFilterGroup/AcademicFilterGroup";
import { LaboranteList } from "./LaboranteList/LaboranteList";
import { SelectedChips } from "./SelectedChips/SelectedChips";
import { useAcademicSelection } from "../hooks/useAcademicSelection";
import { useAcademicCatalog } from "@/modules/academics/hooks/useAcademicCatalog";
import { useStaffAvailability } from "@/modules/student-staff/hooks/useStaffAvailability";
import { MessageSquareText } from "lucide-react";
import { useStaffComments } from "@/modules/student-staff/hooks/useStaffComments";
import { getCurrentAcademicPeriod } from "@/modules/student-staff/lib/period";

import styles from "./InviteLaborantes.module.css";
import shared from "@/styles/shared.module.css";

interface InviteLaborantesProps {
  startDateTime?: string;
  endDateTime?: string;
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function InviteLaborantes({ startDateTime, endDateTime }: InviteLaborantesProps) {
  const { user } = useAuth();
  const panelId = useId();

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [laborantes, setLaborantes] = useState<StaffProfileResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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
  const [busyOnly, setBusyOnly] = useState(false);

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

  const academicFiltered = useMemo(() => {
    const selectedDegrees =
      selectedDegreeIds.length === 0
        ? degreeOptions.map((degree) => degree.id_degree)
        : selectedDegreeIds.filter((degreeId) =>
            degreeOptions.some((degree) => degree.id_degree === degreeId),
          );

    const activeFacultyIds = selectedFacultyIds.length === 0 ? allFacultyIds : selectedFacultyIds;

    return laborantes.filter((laborante) => {
      const degree = laborante.degree;
      if (!degree) {
        return activeFacultyIds.length === 0 && selectedDegrees.length === 0;
      }

      const degreeMatch = catalogDegrees.find((item) => item.id_degree === degree.id_degree);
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
  }, [allFacultyIds, catalogDegrees, degreeOptions, laborantes, selectedDegreeIds, selectedFacultyIds]);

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

  const selectedItems = useMemo(() => {
    const byEmail = new Map(laborantes.map((l) => [l.user_email, l]));
    return selected.map((email) => byEmail.get(email) ?? ({ user_email: email } as StaffProfileResponse));
  }, [laborantes, selected]);

  const toggleLaborante = (email: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, email] : prev.filter((value) => value !== email)));
  };

  const removeLaborante = (email: string) => {
    setSelected((prev) => prev.filter((value) => value !== email));
  };

  const inputRef = useRef<HTMLInputElement>(null);

  const focusInput = () => inputRef.current?.focus();

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Backspace" || query !== "" || selected.length === 0) return;
    e.preventDefault();
    removeLaborante(selected[selected.length - 1]!);
  };

  const getStaffComment = (laborante: StaffProfileResponse) => {
    if (typeof laborante.id_staff !== "number") return null;
    const comment = commentsByStaff.get(laborante.id_staff);
    return comment && comment.trim() ? comment : null;
  };

  const isBusy = (laborante: StaffProfileResponse) => {
    return typeof laborante.id_staff === "number" && busyStaffIds.has(laborante.id_staff);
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

  return (
    <fieldset className={shared.field}>
      <legend className={shared["field__label"]}>Invitar laborantes</legend>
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

        {busyError && (
          <p className={styles.inv__hint} role="alert">
            {busyError}
          </p>
        )}

        <div className={styles.inv__box} onClick={focusInput}>
          <SelectedChips selectedItems={selectedItems} onRemove={removeLaborante} />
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

        {commentsError && (
          <p className={styles.inv__hint} role="alert">
            {commentsError}
          </p>
        )}

        {commentsLoading && !busyLoading && (
          <p className={styles.inv__hint}>Cargando comentarios…</p>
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
        />
      </div>
    </fieldset>
  );
}
