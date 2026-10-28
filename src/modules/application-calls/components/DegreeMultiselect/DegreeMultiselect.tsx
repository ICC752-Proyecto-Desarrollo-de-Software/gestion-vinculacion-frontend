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
 * Tildar una facultad = añadir/quitar en cliente todas sus carreras al
 * `number[]` que ya se envía (el backend no acepta `faculty_ids`; ver plan
 * §T5). Limitación: la convocatoria guarda una **foto** de las carreras; si
 * luego se agrega una carrera nueva a esa facultad, no quedará incluida
 * (a futuro: `faculty_ids` en backend).
 *
 * Cada facultad es un ítem expandible (colapsado por defecto) con checkbox
 * tri-estado: tildado si tiene todas sus carreras, indeterminado si algunas.
 *
 * Los datos salen de `academicApi.listDegrees` (mismo catálogo del onboarding).
 * No renderiza `<form>`: se usa dentro de uno (ActivityForm /
 * ConvocatoriaFormModal), por lo que los toggles son `type="button"`.
 */

import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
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
  /** Facultades abiertas en el árbol (colapsadas por defecto). */
  const [expandedFaculties, setExpandedFaculties] = useState<Set<number>>(
    new Set(),
  );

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

  const toggleFacultyExpanded = (idFaculty: number) => {
    setExpandedFaculties((prev) => {
      const next = new Set(prev);
      if (next.has(idFaculty)) {
        next.delete(idFaculty);
      } else {
        next.add(idFaculty);
      }
      return next;
    });
  };

  /**
   * Check-all de facultad (T5): añade o quita todas sus carreras al valor.
   * Con estado parcial o ninguno el navegador entrega `checked = true`
   * (añade todas); con todas tildadas, `false` (las quita).
   */
  const toggleFacultyDegrees = (group: FacultyGroup, check: boolean) => {
    const ids = group.degrees.map((d) => d.id_degree);
    if (check) {
      const next = new Set(selected);
      for (const id of ids) next.add(id);
      onChange([...next]);
    } else {
      const remove = new Set(ids);
      onChange(selected.filter((id) => !remove.has(id)));
    }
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
          {groups.map((group) => {
            const isExpanded = expandedFaculties.has(group.idFaculty);
            const groupIds = group.degrees.map((d) => d.id_degree);
            const selectedCount = groupIds.filter((id) =>
              selected.includes(id),
            ).length;
            const allGroupSelected =
              groupIds.length > 0 && selectedCount === groupIds.length;
            const someGroupSelected = selectedCount > 0 && !allGroupSelected;
            const label = group.alias
              ? `${group.alias} · ${group.name}`
              : group.name;

            return (
              <div key={group.idFaculty} className={styles.deg__group}>
                <div className={styles["deg__group-header"]}>
                  <input
                    type="checkbox"
                    checked={allGroupSelected}
                    ref={(el) => {
                      // `indeterminate` no es prop de React: se asigna al DOM.
                      if (el) el.indeterminate = someGroupSelected;
                    }}
                    onChange={(e) =>
                      toggleFacultyDegrees(group, e.target.checked)
                    }
                    aria-label={`Seleccionar todas las carreras de ${label}`}
                  />
                  <button
                    type="button"
                    className={styles["deg__group-toggle"]}
                    aria-expanded={isExpanded}
                    onClick={() => toggleFacultyExpanded(group.idFaculty)}
                  >
                    <ChevronDown
                      size={14}
                      aria-hidden
                      className={`${styles.deg__chevron} ${
                        isExpanded ? styles["deg__chevron--open"] : ""
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className={styles.deg__list}>
                    {group.degrees.map((degree) => (
                      <label
                        key={degree.id_degree}
                        className={styles.deg__item}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(degree.id_degree)}
                          onChange={(e) =>
                            toggleDegree(degree.id_degree, e.target.checked)
                          }
                        />
                        <span>{degree.degree_name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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
