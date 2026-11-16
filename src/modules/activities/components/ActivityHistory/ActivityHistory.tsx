"use client";

/**
 * Listado de Actividades Asistidas (historial del laborante).
 *
 * Tarjetas compactas con fecha, nombre, horas cumplidas y estado de
 * confirmación (requisito del listado de actividades asistidas), más el tipo
 * de actividad y los honorarios devengados.
 *
 * Datos de `useActivityHistory` (RF-19 en el frontend); los filtros de
 * nombre, rango de fechas, tipo, orden y confirmación son locales a esta vista
 * (una sola consulta, sin requests adicionales).
 */
import { useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";

import { formatPayment } from "../../lib/payment";
import { activityStartMillis } from "../../lib/date";
import {
  ACTIVITY_TYPES,
  ACTIVITY_TYPE_LABELS,
  type ActivityType,
} from "../../types/activity";
import {
  useActivityHistory,
  type AttendanceState,
  type HistoryRow,
} from "../../hooks/useActivityHistory";
import { useActivityDetail } from "../../providers/activity-detail-provider";
import ActivityCard, {
  type ConfirmationTone,
} from "../ActivityCard/ActivityCard";

import styles from "./ActivityHistory.module.css";

/** Opciones del selector de ordenamiento. */
type SortOption =
  | "date-desc"
  | "date-asc"
  | "name-asc"
  | "name-desc"
  | "hours-desc"
  | "hours-asc"
  | "payment-desc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "date-desc", label: "Fecha (más reciente primero)" },
  { value: "date-asc", label: "Fecha (más antigua primero)" },
  { value: "name-asc", label: "Nombre (A-Z)" },
  { value: "name-desc", label: "Nombre (Z-A)" },
  { value: "hours-desc", label: "Horas (mayor a menor)" },
  { value: "hours-asc", label: "Horas (menor a mayor)" },
  { value: "payment-desc", label: "Pago (mayor a menor)" },
];

const ATTENDANCE_LABELS: Record<AttendanceState, string> = {
  confirmed: "Confirmada",
  absent: "No asistió",
  pending: "Sin registrar",
};

const ATTENDANCE_TONES: Record<AttendanceState, ConfirmationTone> = {
  confirmed: "success",
  absent: "danger",
  pending: "muted",
};

const ATTENDANCE_OPTIONS: { value: "" | AttendanceState; label: string }[] = [
  { value: "", label: "Todas" },
  { value: "confirmed", label: "Confirmada" },
  { value: "absent", label: "No asistió" },
  { value: "pending", label: "Sin registrar" },
];

/** Horas con coma decimal es-CL y hasta dos decimales (`4,5 h`). */
function formatHours(value: number): string {
  return `${value.toLocaleString("es-CL", { maximumFractionDigits: 2 })} h`;
}

/** Comparador según el orden seleccionado (las fechas usan el inicio). */
function comparatorFor(order: SortOption): (a: HistoryRow, b: HistoryRow) => number {
  switch (order) {
    case "date-asc":
      return (a, b) => activityStartMillis(a.activity) - activityStartMillis(b.activity);
    case "name-asc":
      return (a, b) => a.activity.title.localeCompare(b.activity.title, "es");
    case "name-desc":
      return (a, b) => b.activity.title.localeCompare(a.activity.title, "es");
    case "hours-desc":
      return (a, b) => b.hours - a.hours;
    case "hours-asc":
      return (a, b) => a.hours - b.hours;
    case "payment-desc":
      return (a, b) => b.payment - a.payment;
    case "date-desc":
    default:
      return (a, b) => activityStartMillis(b.activity) - activityStartMillis(a.activity);
  }
}

export default function ActivityHistory() {
  const { rows, loading, error, refresh } = useActivityHistory();
  const { openActivityDetail } = useActivityDetail();

  // Filtros locales: una sola consulta al backend, todo el filtrado en memoria.
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState<"" | ActivityType>("");
  const [order, setOrder] = useState<SortOption>("date-desc");
  const [attendance, setAttendance] = useState<"" | AttendanceState>("");

  const hasFilters = Boolean(query || from || to || type || attendance);

  const resetFilters = () => {
    setQuery("");
    setFrom("");
    setTo("");
    setType("");
    setOrder("date-desc");
    setAttendance("");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const fromMs = from ? new Date(`${from}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const toMs = to ? new Date(`${to}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;

    const list = rows.filter((row) => {
      const { activity } = row;
      if (needle && !activity.title.toLowerCase().includes(needle)) return false;
      if (type && activity.activityType !== type) return false;
      if (attendance && row.attendance !== attendance) return false;

      const start = activityStartMillis(activity);
      if (Number.isFinite(start) && (start < fromMs || start > toMs)) return false;
      return true;
    });

    return list.sort(comparatorFor(order));
  }, [rows, query, from, to, type, attendance, order]);

  // Totales solo con asistencia confirmada (coherente con RF-19 y los KPIs).
  const confirmed = useMemo(
    () =>
      filtered.reduce(
        (acc, row) =>
          row.attendance === "confirmed"
            ? { hours: acc.hours + row.hours, payment: acc.payment + row.payment }
            : acc,
        { hours: 0, payment: 0 },
      ),
    [filtered],
  );
  const confirmedHours = Math.round(confirmed.hours * 100) / 100;

  return (
    <section
      className={`${shared.card} ${styles.container}`}
      aria-label="Listado de actividades asistidas"
    >
      <header className={styles.header}>
        <div className={styles.header__text}>
          <h2 className={styles.title}>Listado de Actividades Asistidas</h2>
          <p className={styles.summary}>
            {loading
              ? "Cargando actividades…"
              : `${filtered.length} ${filtered.length === 1 ? "actividad" : "actividades"} · ${formatHours(confirmedHours)} cumplidas · ${formatPayment(confirmed.payment)} (solo asistencia confirmada)`}
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            className={`${shared["btn-secondary"]} ${shared["btn--sm"]}`}
            onClick={resetFilters}
          >
            <RotateCcw size={15} />
            Limpiar filtros
          </button>
        )}
      </header>

      <div className={styles.filters}>
        <div className={styles.search}>
          <Search size={16} className={styles.search__icon} aria-hidden="true" />
          <input
            type="search"
            className={`${shared.input} ${styles.search__input}`}
            placeholder="Buscar por nombre…"
            aria-label="Buscar actividad por nombre"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <label className={styles.field}>
          <span className={styles.field__label}>Desde</span>
          <input
            type="date"
            className={shared.input}
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.field__label}>Hasta</span>
          <input
            type="date"
            className={shared.input}
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>

        <label className={styles.field}>
          <span className={styles.field__label}>Tipo</span>
          <select
            className={shared.input}
            value={type}
            onChange={(event) => setType(event.target.value as "" | ActivityType)}
          >
            <option value="">Todos</option>
            {ACTIVITY_TYPES.map((activityType) => (
              <option key={activityType} value={activityType}>
                {ACTIVITY_TYPE_LABELS[activityType]}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.field__label}>Orden</span>
          <select
            className={shared.input}
            value={order}
            onChange={(event) => setOrder(event.target.value as SortOption)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.field__label}>Confirmación</span>
          <select
            className={shared.input}
            value={attendance}
            onChange={(event) =>
              setAttendance(event.target.value as "" | AttendanceState)
            }
          >
            {ATTENDANCE_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className={styles.grid} role="status" aria-label="Cargando actividades">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} width="100%" height="5.5rem" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="No se pudo cargar el historial"
          message={error}
          onRetry={() => void refresh()}
        />
      ) : filtered.length === 0 ? (
        <p className={styles.empty} role="status">
          {hasFilters
            ? "No hay actividades que coincidan con los filtros."
            : "Aún no tienes actividades realizadas."}
        </p>
      ) : (
        <div className={styles.grid}>
          {filtered.map((row, index) => (
            <div
              className={styles.item}
              key={row.activity.id ?? `${row.activity.title}-${index}`}
            >
              <ActivityCard
                date={row.activity.start}
                title={row.activity.title}
                type={row.activity.activityType}
                location={row.activity.location}
                color={row.activity.color}
                hours={formatHours(row.hours)}
                payment={
                  row.activity.hourlyPayment ? formatPayment(row.payment) : undefined
                }
                confirmation={{
                  label: ATTENDANCE_LABELS[row.attendance],
                  tone: ATTENDANCE_TONES[row.attendance],
                }}
                onDetailsClick={() => {
                  if (row.activity.id !== undefined) {
                    openActivityDetail(row.activity.id);
                  }
                }}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
