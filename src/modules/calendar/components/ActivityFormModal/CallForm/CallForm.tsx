"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import { academicApi, type Degree, type Faculty } from "@/modules/academics/api";
import { useEffect, useMemo, useState } from "react";
import { AcademicFilterGroup } from "../InviteLaborantes/AcademicFilterGroup";
import shared from "@/styles/shared.module.css";
import styles from "./CallForm.module.css";

interface CallFormProps {
  open: boolean;
  value: number[] | null;
  onToggleOpen: (checked: boolean) => void;
  onChange: (next: number[] | null) => void;
}

export function CallForm({ open, value, onToggleOpen, onChange }: CallFormProps) {
  const { user } = useAuth();
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [degrees, setDegrees] = useState<Degree[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [facultiesCollapsed, setFacultiesCollapsed] = useState(true);
  const [degreesCollapsed, setDegreesCollapsed] = useState(true);

  useEffect(() => {
    if (!user) {
      setFaculties([]);
      setDegrees([]);
      return;
    }

    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError(null);

    void Promise.all([academicApi.listFaculties(user), academicApi.listDegrees(user)])
      .then(([facultyList, degreeList]) => {
        if (cancelled) return;
        setFaculties(facultyList);
        setDegrees(degreeList);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Error al cargar catálogo académico para convocatoria:", err);
        setCatalogError(
          err instanceof Error ? err.message : "No se pudieron cargar las facultades y carreras.",
        );
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const selectedDegreeSet = useMemo(() => new Set(value ?? []), [value]);

  const selectedFacultyIds = useMemo(() => {
    if (value === null) return [];
    const ids = new Set<number>();
    for (const degree of degrees) {
      if (selectedDegreeSet.has(degree.id_degree)) ids.add(degree.id_faculty);
    }
    return Array.from(ids);
  }, [degrees, selectedDegreeSet, value]);

  const degreeOptions = useMemo(() => {
    if (selectedFacultyIds.length === 0 && value !== null) return degrees;
    return degrees.filter((degree) => {
      if (value === null) return true;
      return selectedFacultyIds.includes(degree.id_faculty);
    });
  }, [degrees, selectedFacultyIds, value]);

  const facultyCount = useMemo(() => {
    if (value === null) return faculties.length;
    return faculties.filter((faculty) => selectedFacultyIds.includes(faculty.id_faculty)).length;
  }, [faculties, selectedFacultyIds, value]);

  const degreeCount = useMemo(() => {
    if (value === null) return degrees.length;
    return degrees.filter((degree) => selectedDegreeSet.has(degree.id_degree)).length;
  }, [degrees, selectedDegreeSet, value]);

  const toggleFaculty = (facultyId: number, checked: boolean) => {
    const allDegreeIds = degrees.map((degree) => degree.id_degree);
    const source = value === null ? allDegreeIds : [...(value ?? [])];
    const nextSet = new Set(source);
    const facultyDegreeIds = degrees
      .filter((degree) => degree.id_faculty === facultyId)
      .map((degree) => degree.id_degree);

    if (checked) {
      facultyDegreeIds.forEach((id) => nextSet.add(id));
    } else {
      facultyDegreeIds.forEach((id) => nextSet.delete(id));
    }

    const next = Array.from(nextSet);
    onChange(next.length === degrees.length ? null : next);
  };

  const toggleDegree = (degreeId: number, checked: boolean) => {
    const allDegreeIds = degrees.map((degree) => degree.id_degree);
    const source = value === null ? allDegreeIds : [...(value ?? [])];
    const nextSet = new Set(source);

    if (checked) {
      nextSet.add(degreeId);
    } else {
      nextSet.delete(degreeId);
    }

    const next = Array.from(nextSet);
    onChange(next.length === degrees.length ? null : next);
  };

  const toggleAllFaculties = (checked: boolean) => {
    onChange(checked ? null : []);
  };

  const toggleAllDegrees = (checked: boolean) => {
    onChange(checked ? null : []);
  };

  return (
    <fieldset className={shared.field}>
      <legend className={shared["field__label"]}>Convocatoria</legend>

      <label className={styles.call__toggle}>
        <input
          type="checkbox"
          checked={open}
          onChange={(e) => onToggleOpen(e.target.checked)}
        />
        <span>Abrir convocatoria para esta actividad</span>
      </label>

      {open && (
        <div className={styles.call__panel}>
          <p className={styles.call__hint}>
            Los laborantes habilitados podrán solicitar participar en la actividad mientras la convocatoria esté abierta.
          </p>

          <div className={styles.call__summary}>
            <span className={styles.call__summaryLabel}>Seleccionadas</span>
            <strong>
              {value === null ? "Todas las carreras" : `${degreeCount} carrera${degreeCount === 1 ? "" : "s"}`}
            </strong>
          </div>

          <div className={styles.call__filters}>
            <AcademicFilterGroup
              title="Facultades"
              count={facultyCount}
              collapsed={facultiesCollapsed}
              onToggle={() => setFacultiesCollapsed((prev) => !prev)}
              allChecked={value === null}
              onToggleAll={toggleAllFaculties}
              loading={catalogLoading}
              error={catalogError}
              options={faculties.map((faculty) => ({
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
              allChecked={value === null}
              onToggleAll={toggleAllDegrees}
              loading={catalogLoading}
              error={catalogError}
              options={degreeOptions.map((degree) => ({
                id: degree.id_degree,
                label: degree.degree_name,
              }))}
              selectedIds={value === null ? degrees.map((degree) => degree.id_degree) : Array.from(selectedDegreeSet)}
              onToggleOption={toggleDegree}
              emptyMessage="Selecciona una facultad para ver carreras."
            />
          </div>
        </div>
      )}
    </fieldset>
  );
}
