"use client";

/**
 * Selector multiselección de carreras agrupadas por facultad.
 *
 * Modelo de valor:
 *  - `null` = "Todas las carreras" (se envía `degree_ids: []` al backend).
 *  - `number[]` = solo las carreras tildadas (puede venir vacío mientras el
 *    usuario elige; el formulario padre valida que, si restringe, seleccione
 *    al menos una).
 *
 * Los datos salen de `academicApi.listDegrees` (mismo catálogo del onboarding).
 * No renderiza `<form>`: se usa dentro de uno (ActivityForm / ConvocatoriaFormModal).
 */

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { academicApi, type Degree } from "@/modules/academics/api";
import styles from "./DegreeMultiselect.module.css";

export interface DegreeMultiselectProps {
  /** `null` = todas las carreras. */
  value: number[] | null;
  onChange: (value: number[] | null) => void;
  /** Desactiva todas las casillas (p. ej. mientras se envía el formulario). */
  disabled?: boolean;
  /** Texto de la leyenda del fieldset. @default "Carreras destinatarias" */
  legend?: string;
}

interface FacultyGroup {
  idFaculty: number;
  name: string;
  alias?: string | null;
  degrees: Degree[];
}

/** Agrupa por facultad preservando el orden del catálogo. */
function groupByFaculty(degrees: Degree[]): FacultyGroup[] {
  const groups = new Map<number, FacultyGroup>();
  for (const degree of degrees) {
    let group = groups.get(degree.id_faculty);
    if (!group) {
      group = {
        idFaculty: degree.id_faculty,
        name: degree.faculty_name ?? "",
        alias: degree.faculty_alias,
        degrees: [],
      };
      groups.set(degree.id_faculty, group);
    }
    group.degrees.push(degree);
  }
  return [...groups.values()];
}

export default function DegreeMultiselect({
  value,
  onChange,
  disabled = false,
  legend = "Carreras destinatarias",
}: DegreeMultiselectProps) {
  const { user } = useAuth();
  const [degrees, setDegrees] = useState<Degree[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setDegrees(await academicApi.listDegrees(user));
    } catch (err: unknown) {
      console.error("Error al cargar carreras:", err);
      setError(err instanceof Error ? err.message : "No se pudieron cargar las carreras.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const allSelected = value === null;
  const selected = value ?? [];

  const toggleAll = (checked: boolean) => {
    onChange(checked ? null : []);
  };

  const toggleDegree = (idDegree: number, checked: boolean) => {
    const next = checked
      ? [...selected, idDegree]
      : selected.filter((id) => id !== idDegree);
    onChange(next);
  };

  const groups = groupByFaculty(degrees);

  return (
    <fieldset className={styles.deg} disabled={disabled}>
      <legend className={styles.deg__legend}>{legend}</legend>

      <label className={styles.deg__all}>
        <input
          type="checkbox"
          checked={allSelected}
          onChange={(e) => toggleAll(e.target.checked)}
        />
        Todas las carreras
      </label>

      {loading && <p className={styles.deg__hint}>Cargando carreras…</p>}

      {!loading && error && (
        <p className={styles.deg__error} role="alert">
          {error}
          <button type="button" className={styles.deg__retry} onClick={() => void load()}>
            Reintentar
          </button>
        </p>
      )}

      {!loading && !error && !allSelected && (
        <div className={styles.deg__groups}>
          {groups.map((group) => (
            <div key={group.idFaculty} className={styles.deg__group}>
              <p className={styles["deg__group-name"]}>
                {group.alias ? `${group.alias} · ` : ""}
                {group.name}
              </p>
              <div className={styles.deg__list}>
                {group.degrees.map((degree) => (
                  <label key={degree.id_degree} className={styles.deg__item}>
                    <input
                      type="checkbox"
                      checked={selected.includes(degree.id_degree)}
                      onChange={(e) => toggleDegree(degree.id_degree, e.target.checked)}
                    />
                    <span>{degree.degree_name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          {selected.length === 0 && (
            <p className={styles.deg__hint}>
              Selecciona al menos una carrera, o vuelve a marcar «Todas las carreras».
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}
