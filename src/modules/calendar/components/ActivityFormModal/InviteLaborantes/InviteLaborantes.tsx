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
import { studentStaffApi } from "@/modules/student-staff/api";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./InviteLaborantes.module.css";
import shared from "@/styles/shared.module.css";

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

export default function InviteLaborantes() {
  const { user } = useAuth();
  const panelId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  /** `user_email` de los tildados (identificador único del catálogo). */
  const [selected, setSelected] = useState<string[]>([]);
  const [laborantes, setLaborantes] = useState<StaffProfileResponse[]>([]);
  const [loading, setLoading] = useState(false);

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

  // Carga perezosa: al primer expand.
  useEffect(() => {
    if (!open || loadedRef.current) return;
    loadedRef.current = true;
    void load();
  }, [open, load]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return laborantes;
    return laborantes.filter((l) =>
      normalize(`${l.user_name ?? ""} ${l.user_lastname ?? ""} ${l.user_email}`).includes(q),
    );
  }, [laborantes, query]);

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

          <div className={styles.inv__list} role="group" aria-label="Laborantes disponibles">
            {loading && <p className={styles.inv__hint}>Cargando laborantes…</p>}

            {!loading && filtered.length === 0 && (
              <p className={styles.inv__hint}>
                {laborantes.length === 0
                  ? "No hay laborantes aprobados disponibles."
                  : "Ningún laborante coincide con la búsqueda."}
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
                    <span className={styles.inv__itemEmail}>{laborante.user_email}</span>
                  </span>
                </label>
              ))}
          </div>
        </div>
      )}
    </fieldset>
  );
}
