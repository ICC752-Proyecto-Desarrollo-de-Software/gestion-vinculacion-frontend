"use client";

/**
 * Listado compartido de actividades en tarjetas compactas.
 *
 * Es la vista base de `/historial` (laborante) y `/linea-tiempo`
 * (coordinador): filtros locales de nombre, rango de fechas, tipo y orden,
 * más el filtro extra que pida cada vista —confirmación de asistencia
 * (`withAttendance`) o estado de la actividad (`withStatus`)— y su resumen
 * en el encabezado.
 *
 * El encabezado es: título; debajo, el resumen y a su derecha la búsqueda
 * (siempre visible, más pequeña) con el botón que despliega el panel de
 * filtros (rango, tipo, orden y el estado/confirmación de la vista).
 *
 * El componente es **presentacional**: no consulta el backend. Cada vista
 * trae sus `items` (datos ya normalizados) y controla además el rango
 * `from`/`to`, que es a la vez el filtro visible y el que la vista usa para
 * pedir los datos al backend.
 *
 * Con el orden por fecha (`date-asc`/`date-desc`) la lista se agrupa por mes
 * y muestra un separador («Septiembre 2026»); con cualquier otro orden la
 * lista va plana, porque los meses dejarían de ser contiguos.
 */
import { useId, useMemo, useState } from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";

import { formatPayment } from "../../lib/payment";
import { activityStartMillis } from "../../lib/date";
import type { ActivityPeriod } from "../../lib/capabilities";
import {
  ACTIVITY_TYPES,
  ACTIVITY_TYPE_LABELS,
  type Activity,
  type ActivityType,
} from "../../types/activity";
import type { AttendanceState } from "../../hooks/useActivityHistory";
import ActivityCard, {
  type ConfirmationTone,
} from "../ActivityCard/ActivityCard";

import styles from "./ActivityTimelineList.module.css";

/** Opciones del selector de ordenamiento. */
type SortOption =
  | "date-desc"
  | "date-asc"
  | "name-asc"
  | "name-desc"
  | "hours-desc"
  | "hours-asc"
  | "payment-desc";

/** Orden común a ambas vistas. */
const BASE_SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "date-desc", label: "Fecha (más reciente primero)" },
  { value: "date-asc", label: "Fecha (más antigua primero)" },
  { value: "name-asc", label: "Nombre (A-Z)" },
  { value: "name-desc", label: "Nombre (Z-A)" },
];

/** Órdenes que solo tienen sentido con las métricas del historial. */
const METRIC_SORT_OPTIONS: { value: SortOption; label: string }[] = [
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

const PERIOD_LABELS: Record<ActivityPeriod, string> = {
  pasada: "Pasada",
  en_curso: "En curso",
  futura: "Futura",
};

const PERIOD_TONES: Record<ActivityPeriod, ConfirmationTone> = {
  pasada: "muted",
  en_curso: "success",
  futura: "info",
};

const PERIOD_OPTIONS: { value: "" | ActivityPeriod; label: string }[] = [
  { value: "", label: "Todas" },
  { value: "pasada", label: "Pasadas" },
  { value: "en_curso", label: "En curso" },
  { value: "futura", label: "Futuras" },
];

/** Horas con coma decimal es-CL y hasta dos decimales (`4,5 h`). */
function formatHours(value: number): string {
  return `${value.toLocaleString("es-CL", { maximumFractionDigits: 2 })} h`;
}

/** Mes en minúsculas en español (`"septiembre"`); el label lo capitaliza. */
const MONTH_NAME_FORMATTER = new Intl.DateTimeFormat("es-CL", { month: "long" });

/** Capitaliza la primera letra (`"septiembre"` → `"Septiembre"`). */
function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Bloque contiguo de tarjetas del mismo mes. */
interface MonthGroup {
  /** Clave estable del mes (`"2026-9"`); `"sin-fecha"` si la fecha no parsea. */
  key: string;
  /** Texto del separador (`"Septiembre 2026"`); `null` = sin separador. */
  label: string | null;
  items: TimelineItem[];
}

/**
 * Agrupa una lista **ya ordenada** por fecha en bloques por mes.
 *
 * Solo se usa con `date-asc`/`date-desc`: en cualquier otro orden los meses
 * no serían contiguos y el separador mentiría sobre el agrupamiento.
 */
function groupByMonth(items: TimelineItem[]): MonthGroup[] {
  const groups: MonthGroup[] = [];

  for (const item of items) {
    const millis = activityStartMillis(item.activity);
    const date = Number.isFinite(millis) ? new Date(millis) : null;

    const key = date ? `${date.getFullYear()}-${date.getMonth()}` : "sin-fecha";
    const label = date
      ? `${capitalize(MONTH_NAME_FORMATTER.format(date))} ${date.getFullYear()}`
      : "Sin fecha";

    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, label, items: [item] });
    }
  }

  return groups;
}

/** Fila del listado: la actividad y la metadata que pinta cada vista. */
export interface TimelineItem {
  activity: Activity;
  /** Duración en horas (RF-19); solo la pinta `withAttendance`. */
  hours?: number;
  /** Honorarios en CLP (RF-19); solo los pinta `withAttendance`. */
  payment?: number;
  /** Estado de confirmación de asistencia; solo lo pinta `withAttendance`. */
  attendance?: AttendanceState;
  /** Periodo de la actividad; solo lo pinta `withStatus`. */
  period?: ActivityPeriod;
}

interface ActivityTimelineListProps {
  /** Filas ya normalizadas (el backend no se consulta aquí). */
  items: TimelineItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /** Texto cuando no hay actividades y no hay filtros activos. */
  emptyLabel: string;
  /** Título del estado de error (por defecto, genérico para ambas vistas). */
  errorTitle?: string;
  /** Muestra horas, honorarios y confirmación de asistencia (historial). */
  withAttendance?: boolean;
  /** Muestra el chip y el filtro de estado (línea de tiempo). */
  withStatus?: boolean;
  /** Rango visible (`YYYY-MM-DD`); lo controla la vista que trae los datos. */
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  /** Restaura el rango por defecto al limpiar los filtros. */
  onResetDates: () => void;
  /** Orden con el que arranca la lista y con el que se limpia. */
  defaultOrder?: SortOption;
  onDetails: (activity: Activity) => void;
}

/** Comparador según el orden seleccionado (las fechas usan el inicio). */
function comparatorFor(order: SortOption): (a: TimelineItem, b: TimelineItem) => number {
  switch (order) {
    case "date-asc":
      return (a, b) => activityStartMillis(a.activity) - activityStartMillis(b.activity);
    case "name-asc":
      return (a, b) => a.activity.title.localeCompare(b.activity.title, "es");
    case "name-desc":
      return (a, b) => b.activity.title.localeCompare(a.activity.title, "es");
    case "hours-desc":
      return (a, b) => (b.hours ?? 0) - (a.hours ?? 0);
    case "hours-asc":
      return (a, b) => (a.hours ?? 0) - (b.hours ?? 0);
    case "payment-desc":
      return (a, b) => (b.payment ?? 0) - (a.payment ?? 0);
    case "date-desc":
    default:
      return (a, b) => activityStartMillis(b.activity) - activityStartMillis(a.activity);
  }
}

export default function ActivityTimelineList({
  items,
  loading,
  error,
  refresh,
  emptyLabel,
  errorTitle = "No se pudo cargar el listado",
  withAttendance = false,
  withStatus = false,
  from,
  to,
  onFromChange,
  onToChange,
  onResetDates,
  defaultOrder = "date-desc",
  onDetails,
}: ActivityTimelineListProps) {
  // Filtros locales: una sola consulta al backend, todo el filtrado en memoria.
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"" | ActivityType>("");
  const [order, setOrder] = useState<SortOption>(defaultOrder);
  const [attendance, setAttendance] = useState<"" | AttendanceState>("");
  const [period, setPeriod] = useState<"" | ActivityPeriod>("");
  /** Panel de filtros (rango, tipo, orden, estado) abierto o no. */
  const [showFilters, setShowFilters] = useState(false);
  const filtersPanelId = useId();

  const hasFilters = Boolean(query || from || to || type || attendance || period);

  const resetFilters = () => {
    setQuery("");
    setType("");
    setOrder(defaultOrder);
    setAttendance("");
    setPeriod("");
    onResetDates();
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const fromMs = from ? new Date(`${from}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const toMs = to ? new Date(`${to}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;

    const list = items.filter((item) => {
      const { activity } = item;
      if (needle && !activity.title.toLowerCase().includes(needle)) return false;
      if (type && activity.activityType !== type) return false;
      if (attendance && item.attendance !== attendance) return false;
      if (period && item.period !== period) return false;

      const start = activityStartMillis(activity);
      if (Number.isFinite(start) && (start < fromMs || start > toMs)) return false;
      return true;
    });

    return list.sort(comparatorFor(order));
  }, [items, query, from, to, type, attendance, period, order]);

  // Resumen del encabezado, según el tipo de listado.
  const summary = useMemo(() => {
    if (loading) return "Cargando actividades…";
    const count = `${filtered.length} ${filtered.length === 1 ? "actividad" : "actividades"}`;

    if (withAttendance) {
      // Totales solo con asistencia confirmada (coherente con RF-19 y los KPIs).
      const totals = filtered.reduce(
        (acc, item) =>
          item.attendance === "confirmed"
            ? { hours: acc.hours + (item.hours ?? 0), payment: acc.payment + (item.payment ?? 0) }
            : acc,
        { hours: 0, payment: 0 },
      );
      const hours = Math.round(totals.hours * 100) / 100;
      return `${count} · ${formatHours(hours)} cumplidas · ${formatPayment(totals.payment)} (solo asistencia confirmada)`;
    }

    if (withStatus) {
      const totals: Record<ActivityPeriod, number> = { pasada: 0, en_curso: 0, futura: 0 };
      for (const item of filtered) {
        if (item.period) totals[item.period] += 1;
      }
      return (
        `${count} · ${totals.pasada} ${totals.pasada === 1 ? "pasada" : "pasadas"}` +
        ` · ${totals.en_curso} en curso · ${totals.futura} ${totals.futura === 1 ? "futura" : "futuras"}`
      );
    }

    return count;
  }, [filtered, loading, withAttendance, withStatus]);

  const sortOptions = withAttendance
    ? [...BASE_SORT_OPTIONS, ...METRIC_SORT_OPTIONS]
    : BASE_SORT_OPTIONS;

  // Separadores de mes solo con orden por fecha: en cualquier otro orden los
  // meses no serían contiguos y el label no describiría la lista.
  const showMonthGroups = order === "date-asc" || order === "date-desc";
  const groups = useMemo<MonthGroup[]>(
    () =>
      showMonthGroups
        ? groupByMonth(filtered)
        : [{ key: "all", label: null, items: filtered }],
    [filtered, showMonthGroups],
  );

  return (
    <section
      className={`${shared.card} ${styles.container}`}
      aria-label={withAttendance ? "Listado de actividades asistidas" : "Listado de actividades"}
    >
      <header className={styles.header}>

        {/* Resumen a la izquierda; a su derecha, en su propio contenedor
            flex, la búsqueda (siempre visible, más pequeña) y el botón que
            despliega el panel de filtros. */}
        <div className={styles.header__meta}>
          <p className={styles.summary}>{summary}</p>

          <div className={styles.header__actions}>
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

            <button
              type="button"
              className={`${styles["filter-toggle"]} ${
                showFilters ? styles["filter-toggle--active"] : ""
              }`}
              aria-expanded={showFilters}
              aria-controls={filtersPanelId}
              aria-label="Mostrar u ocultar filtros"
              onClick={() => setShowFilters((prev) => !prev)}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {showFilters && (
        <div id={filtersPanelId} className={styles.filters}>
          <label className={styles.field}>
            <span className={styles.field__label}>Desde</span>
            <input
              type="date"
              className={shared.input}
              value={from}
              max={to || undefined}
              onChange={(event) => onFromChange(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.field__label}>Hasta</span>
            <input
              type="date"
              className={shared.input}
              value={to}
              min={from || undefined}
              onChange={(event) => onToChange(event.target.value)}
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
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {withAttendance && (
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
          )}

          {withStatus && (
            <label className={styles.field}>
              <span className={styles.field__label}>Estado</span>
              <select
                className={shared.input}
                value={period}
                onChange={(event) =>
                  setPeriod(event.target.value as "" | ActivityPeriod)
                }
              >
                {PERIOD_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {hasFilters && (
            <div className={styles.filters__actions}>
              <button
                type="button"
                className={`${shared["btn-secondary"]} ${shared["btn--sm"]}`}
                onClick={resetFilters}
              >
                <RotateCcw size={15} />
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className={styles.grid} role="status" aria-label="Cargando actividades">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} width="100%" height="5.5rem" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={errorTitle}
          message={error}
          onRetry={() => void refresh()}
        />
      ) : filtered.length === 0 ? (
        <p className={styles.empty} role="status">
          {hasFilters
            ? "No hay actividades que coincidan con los filtros."
            : emptyLabel}
        </p>
      ) : (
        <div className={styles.grid}>
          {groups.map((group) => (
            <div className={styles.group} key={group.key}>
              {group.label && (
                <h3 className={styles["month-label"]}>{group.label}</h3>
              )}

              {group.items.map((item, index) => (
                <div
                  className={styles.item}
                  key={item.activity.id ?? `${group.key}-${index}`}
                >
                  <ActivityCard
                    date={item.activity.start}
                    title={item.activity.title}
                    type={item.activity.activityType}
                    location={item.activity.location}
                    color={item.activity.color}
                    hours={
                      withAttendance && item.hours !== undefined
                        ? formatHours(item.hours)
                        : undefined
                    }
                    payment={
                      withAttendance &&
                      item.activity.hourlyPayment &&
                      item.payment !== undefined
                        ? formatPayment(item.payment)
                        : undefined
                    }
                    confirmation={confirmationFor(item, { withAttendance, withStatus })}
                    onDetailsClick={() => {
                      if (item.activity.id !== undefined) {
                        onDetails(item.activity);
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Chip de la tarjeta según la vista activa (asistencia o periodo). */
function confirmationFor(
  item: TimelineItem,
  { withAttendance, withStatus }: { withAttendance: boolean; withStatus: boolean },
): { label: string; tone: ConfirmationTone } | undefined {
  if (withAttendance && item.attendance) {
    return { label: ATTENDANCE_LABELS[item.attendance], tone: ATTENDANCE_TONES[item.attendance] };
  }
  if (withStatus && item.period) {
    return { label: PERIOD_LABELS[item.period], tone: PERIOD_TONES[item.period] };
  }
  return undefined;
}
