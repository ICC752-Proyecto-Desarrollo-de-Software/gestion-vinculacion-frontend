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
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import { AcademicFilterGroup } from "./AcademicFilterGroup/AcademicFilterGroup";
import { LaboranteList } from "./LaboranteList/LaboranteList";
import { useAcademicSelection } from "../hooks/useAcademicSelection";
import { useAcademicCatalog } from "@/modules/academics/hooks/useAcademicCatalog";
import { useStaffAvailability } from "@/modules/student-staff/hooks/useStaffAvailability";
import { X } from "lucide-react";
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

function displayName(laborante: StaffProfileResponse): string {
  const name = `${laborante.user_name ?? ""} ${laborante.user_lastname ?? ""}`.trim();
  return name || laborante.user_email;
}

/** Inicial del correo para el avatar circular (mismo criterio que el sidebar). */
function emailInitial(laborante: StaffProfileResponse): string {
  return laborante.user_email ? laborante.user_email.charAt(0).toUpperCase() : "?";
}

export default function InviteLaborantes({ startDateTime, endDateTime }: InviteLaborantesProps) {
  const { user } = useAuth();
  const panelId = useId();

  const [query, setQuery] = useState("");
  /** Lista desplegable bajo el campo de búsqueda (tipo combobox de navegador). */
  const [open, setOpen] = useState(false);
  /** <dialog> ancestro: destino del portal del dropdown (lo saca del body
   *  scrolleable para que no lo recorte). */
  const [dialogEl, setDialogEl] = useState<HTMLDialogElement | null>(null);
  /** Geometría del dropdown relativa al diálogo (en px, vía getBoundingClientRect). */
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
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

  /** Coincidencias antes de ocultar los ya invitados (para el mensaje vacío). */
  const matches = useMemo(() => {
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

  /** Lo que se pinta en el dropdown: las coincidencias SIN los ya invitados
   *  (al marcar uno desaparece de la lista; al quitarlo de «Invitados» vuelve). */
  const filtered = useMemo(
    () => matches.filter((laborante) => !selected.includes(laborante.user_email)),
    [matches, selected],
  );

  /** Coincidencias ocultas porque ya están en «Invitados». */
  const invitedHidden = matches.length - filtered.length;

  const listEmptyMessage =
    laborantes.length > 0 && filtered.length === 0 && invitedHidden > 0
      ? "Todos los laborantes que coinciden ya están invitados."
      : null;

  const selectedItems = useMemo(() => {
    const byEmail = new Map(laborantes.map((l) => [l.user_email, l]));
    return selected.map((email) => byEmail.get(email) ?? ({ user_email: email } as StaffProfileResponse));
  }, [laborantes, selected]);

  const toggleLaborante = (email: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, email] : prev.filter((value) => value !== email)));
    // Al marcar, el ítem desaparece del dropdown y su checkbox se desmonta:
    // sin reenfocar, el foco cae al <body> y Escape cerraría el modal entero.
    if (checked) focusInput();
  };

  const removeLaborante = (email: string) => {
    setSelected((prev) => prev.filter((value) => value !== email));
  };

  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  /** Evita que reenfocar el input tras Escape vuelva a abrir el dropdown. */
  const suppressOpenRef = useRef(false);

  /** Geometría del dropdown relativa al <dialog>. Al ser hijo directo del
   *  diálogo (portal) escapa el recorte del body scrolleable; el tope de
   *  altura evita que se salga del viewport por abajo. */
  const measure = useCallback((dlg: HTMLDialogElement | null) => {
    const box = boxRef.current;
    if (!box || !dlg) {
      setPos(null);
      return;
    }
    const b = box.getBoundingClientRect();
    const d = dlg.getBoundingClientRect();
    setPos({
      top: b.bottom - d.top + 6,
      left: b.left - d.left,
      width: b.width,
      maxHeight: Math.max(160, Math.min(380, window.innerHeight - b.bottom - 16)),
    });
  }, []);

  const openDropdown = useCallback(() => {
    if (suppressOpenRef.current) {
      suppressOpenRef.current = false;
      return;
    }
    const dlg = inputRef.current?.closest("dialog") ?? null;
    setDialogEl(dlg);
    measure(dlg);
    setOpen(true);
  }, [measure]);

  const focusInput = () => inputRef.current?.focus();

  /** Cierra el dropdown devolviendo el foco al input (sin reabrirlo). */
  const closeDropdownFromKey = () => {
    const input = inputRef.current;
    if (input && document.activeElement !== input) {
      suppressOpenRef.current = true;
      input.focus();
    }
    setOpen(false);
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Escape cierra solo el dropdown; si está cerrado, el evento sigue hacia
    // el <dialog> y cierra el modal (comportamiento nativo intacto).
    if (e.key === "Escape") {
      if (!open) return;
      e.preventDefault();
      e.stopPropagation();
      closeDropdownFromKey();
      return;
    }

    if (e.key !== "Backspace" || query !== "" || selected.length === 0) return;
    e.preventDefault();
    removeLaborante(selected[selected.length - 1]!);
  };

  /** Escape con el foco dentro de la lista (checkbox): idem. */
  const handleDropdownKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    closeDropdownFromKey();
  };

  /** El dropdown vive en un portal (hijo del <dialog>), así que "dentro" es
   *  wrapper del campo O dropdown. */
  const isInside = useCallback((node: Node | null) => {
    if (!node) return false;
    return searchRef.current?.contains(node) === true || dropdownRef.current?.contains(node) === true;
  }, []);

  /** Teclado (Tab): el foco salió del campo o de la lista → cierra. Los clics
   *  fuera los resuelve el pointerdown de abajo (relatedTarget es null ahí). */
  const handleSearchBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (!next || isInside(next)) return;
    // El foco cayó en el propio <dialog>: ocurre al pulsar algo no focusable
    // dentro del dropdown (una fila o su scrollbar), porque el checkbox oculto
    // solo recibe foco en el `click`. Cerrar aquí desmontaría la lista ANTES de
    // que se emita el click y la selección nunca ocurriría; lo decide el
    // pointerdown (que sí distingue dentro/fuera).
    if (next === dialogEl) return;
    setOpen(false);
  };

  // Clic fuera del campo o de la lista (incluido el scrollbar del dropdown,
  // cuyo target sigue siendo el propio dropdown) → cierra.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && isInside(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, isInside]);

  // Recalcula al redimensionar o al scrollear cualquier ancestro (el cuerpo
  // del modal es el contenedor con scroll: el input se mueve y el dropdown lo sigue).
  useEffect(() => {
    if (!open || !dialogEl) return;
    const update = () => measure(dialogEl);
    update();
    window.addEventListener("resize", update);
    document.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, true);
    };
  }, [open, dialogEl, measure]);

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
      <div className={styles.inv__panel}>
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

        {/* Campo + dropdown: el wrapper es la ancla y el origen del portal. */}
        <div ref={searchRef} className={styles.inv__search} onBlur={handleSearchBlur}>
          <div
            ref={boxRef}
            className={styles.inv__box}
            onClick={() => {
              focusInput();
              openDropdown();
            }}
          >
            <input
              ref={inputRef}
              type="search"
              className={styles.inv__input}
              placeholder="Buscar laborante…"
              aria-label="Buscar laborante"
              role="combobox"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={openDropdown}
              onKeyDown={handleInputKeyDown}
            />
          </div>

          {/* Lista de laborantes: solo al hacer clic/foco en el campo. Se porta
              al <dialog> para quedar POR SOBRE el modal y sin recorte del body
              scrolleable; la posición se calcula en JS y sigue al input. */}
          {open && dialogEl && pos &&
            createPortal(
              <div
                ref={dropdownRef}
                id={panelId}
                className={styles.inv__dropdown}
                style={{
                  top: pos.top,
                  left: pos.left,
                  width: pos.width,
                  maxHeight: pos.maxHeight,
                }}
                onKeyDown={handleDropdownKeyDown}
              >
                {busyError && (
                  <p className={styles.inv__hint} role="alert">
                    {busyError}
                  </p>
                )}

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
                  emptyMessage={listEmptyMessage}
                />
              </div>,
              dialogEl,
            )}
        </div>

        {/* Sección en flujo con los laborantes ya elegidos. */}
        <div className={styles.inv__invitados}>
          <span className={styles["inv__invitados-title"]}>Invitados</span>

          {selectedItems.length === 0 ? (
            <p className={styles.inv__hint}>Ningún laborante invitado aún.</p>
          ) : (
            <ul className={styles["inv__invitados-list"]}>
              {selectedItems.map((laborante) => (
                <li key={laborante.user_email} className={styles["inv__invitados-item"]}>
                  <span className={styles["inv__invitados-avatar"]} aria-hidden="true">
                    {emailInitial(laborante)}
                  </span>
                  <span className={styles["inv__invitados-text"]}>
                    <span className={styles["inv__invitados-name"]}>{displayName(laborante)}</span>
                    <span className={styles["inv__invitados-email"]}>{laborante.user_email}</span>
                  </span>
                  <button
                    type="button"
                    className={styles["inv__invitados-remove"]}
                    aria-label={`Quitar a ${displayName(laborante)}`}
                    onClick={() => removeLaborante(laborante.user_email)}
                  >
                    <X size={14} aria-hidden />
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
