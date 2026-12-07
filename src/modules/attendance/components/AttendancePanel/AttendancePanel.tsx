"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ClipboardCheck,
  Pencil,
  MapPin,
  Trash2,
  Wallet,
} from "lucide-react";

import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import shared from "@/styles/shared.module.css";
import ActivityFormModal from "@/modules/activities/components/ActivityFormModal/ActivityFormModal";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import {
  formatActivityDate,
  isActivityFinished,
} from "@/modules/activities/lib/date";
import {
  canDeleteActivity,
  canEditActivity,
} from "@/modules/activities/lib/capabilities";
import {
  ACTIVITY_STATUS_LABELS,
  type Activity,
  type ActivityStatus,
} from "@/modules/activities/types/activity";

import { useAttendanceModal } from "../../providers/attendance-provider";
import styles from "./AttendancePanel.module.css";

type StatusFilter = "todas" | Extract<ActivityStatus, "programada" | "finalizada">;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "todas", label: "Todos los estados" },
  { value: "programada", label: "Programadas" },
  { value: "finalizada", label: "Finalizadas" },
];

const pad = (value: number): string => String(value).padStart(2, "0");

function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Primer y último día del mes actual, en formato de `<input type="date">`. */
function currentMonthBounds(): { from: string; to: string } {
  const now = new Date();
  return {
    from: toDateInput(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: toDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

/** Formato estable de monto, sin depender del locale del servidor. */
function formatPayment(value: number): string {
  return `$${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/**
 * Panel de registro de asistencia (ruta `/actividades`).
 *
 * Lista las actividades del rango y abre el modal de asistencia. No consulta
 * la asistencia de cada actividad al cargar: eso ocurre solo al abrir el modal.
 */
export default function AttendancePanel() {
  const { openAttendance } = useAttendanceModal();

  const [from, setFrom] = useState(() => currentMonthBounds().from);
  const [to, setTo] = useState(() => currentMonthBounds().to);
  const [status, setStatus] = useState<StatusFilter>("todas");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const range = useMemo(
    () => ({
      timeMin: from ? new Date(`${from}T00:00:00`) : undefined,
      timeMax: to ? new Date(`${to}T23:59:59`) : undefined,
    }),
    [from, to],
  );

  const {
    activities,
    loading,
    error,
    refresh,
    updateActivity,
    removeActivity,
  } = useActivities(range);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return activities.filter((activity) => {
      if (status !== "todas" && activity.status !== status) return false;
      if (!term) return true;

      return `${activity.title} ${activity.location ?? ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [activities, status, query]);

  const handleOpen = (activity: Activity) => {
    if (activity.id == null || !isActivityFinished(activity)) return;

    openAttendance(String(activity.id), {
      title: activity.title,
      start: activity.start,
      end: activity.end,
      location: activity.location,
      status: activity.status,
      hourlyPayment: activity.hourlyPayment,
    });
  };

  const handleUpdateActivity = async (updated: Activity): Promise<void> => {
    if (!editing || !canEditActivity(editing)) return;

    setActionError(null);
    await updateActivity(updated);
    setEditing(null);
  };

  const handleDeleteActivity = async (activity: Activity) => {
    if (activity.id == null || deletingId !== null) return;
    if (!canDeleteActivity(activity)) return;

    const warning =
      "¿Eliminar la actividad? Se cancelará, se quitará del calendario y no podrá deshacerse desde la aplicación.";

    if (!window.confirm(warning)) return;

    const activityId = String(activity.id);
    setActionError(null);
    setDeletingId(activityId);
    try {
      await removeActivity(activityId);
    } catch (err: unknown) {
      console.error("Error al eliminar la actividad:", err);
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar la actividad.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.panel}>
      <header className={styles.header}>
        <h1 className={styles.title}>Registro de asistencia</h1>
        <p className={styles.subtitle}>
          Selecciona una actividad para registrar quién asistió y confirmar las
          horas trabajadas.
        </p>
      </header>

      <div className={styles.filters}>
        <label className={styles.filter}>
          <span className={styles.filterLabel}>Desde</span>
          <input
            type="date"
            className={shared.input}
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>

        <label className={styles.filter}>
          <span className={styles.filterLabel}>Hasta</span>
          <input
            type="date"
            className={shared.input}
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>

        <label className={styles.filter}>
          <span className={styles.filterLabel}>Estado</span>
          <select
            className={shared.input}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as StatusFilter)
            }
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={`${styles.filter} ${styles.filterWide}`}>
          <span className={styles.filterLabel}>Buscar</span>
          <input
            type="search"
            className={shared.input}
            placeholder="Título o lugar de la actividad"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {actionError && (
        <p className={styles.actionError} role="alert">
          {actionError}
        </p>
      )}

      {loading && (
        <div
          className={styles.list}
          role="status"
          aria-label="Cargando actividades"
        >
          <Skeleton width="100%" height="8rem" radius="0.75rem" />
          <Skeleton width="100%" height="8rem" radius="0.75rem" />
          <Skeleton width="100%" height="8rem" radius="0.75rem" />
        </div>
      )}

      {!loading && error && (
        <ErrorState
          title="No se pudieron cargar las actividades"
          message={error}
          onRetry={() => void refresh()}
        />
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className={styles.empty}>
          {activities.length === 0
            ? "No hay actividades en el rango de fechas seleccionado."
            : "No hay actividades que coincidan con los filtros."}
        </p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className={styles.list}>
          {filtered.map((activity) => {
            const editable = canEditActivity(activity);
            const deletable = canDeleteActivity(activity);

            return (
              <article
                key={String(activity.id ?? `${activity.title}-${activity.start}`)}
                className={styles.card}
              >
                <div className={styles.cardHeader}>
                  <span className={styles.cardDate}>
                    <CalendarDays size={14} aria-hidden="true" />
                    {formatActivityDate(activity.start)}
                  </span>

                  {activity.status && (
                    <span
                      className={`${styles.badge} ${
                        styles[`badge--${activity.status}`] ?? ""
                      }`}
                    >
                      {ACTIVITY_STATUS_LABELS[activity.status]}
                    </span>
                  )}
                </div>

                <h2 className={styles.cardTitle}>{activity.title}</h2>

                <div className={styles.metaRow}>
                  {activity.location && (
                    <span className={styles.meta}>
                      <MapPin size={14} aria-hidden="true" />
                      {activity.location}
                    </span>
                  )}
                  {typeof activity.hourlyPayment === "number" && (
                    <span className={styles.meta}>
                      <Wallet size={14} aria-hidden="true" />
                      Pago por hora: {formatPayment(activity.hourlyPayment)}
                    </span>
                  )}
                </div>

                <div className={styles.cardActions}>
                  {editable && (
                    <button
                      type="button"
                      className={`${shared["btn-secondary"]} ${shared["btn--sm"]}`}
                      onClick={() => setEditing(activity)}
                      disabled={activity.id == null || deletingId !== null}
                    >
                      <Pencil size={16} aria-hidden="true" />
                      Editar
                    </button>
                  )}
                  {deletable && (
                    <button
                      type="button"
                      className={`${shared["btn-danger"]} ${shared["btn--sm"]}`}
                      onClick={() => void handleDeleteActivity(activity)}
                      disabled={activity.id == null || deletingId !== null}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      {deletingId === String(activity.id)
                        ? "Eliminando…"
                        : "Eliminar"}
                    </button>
                  )}
                  {isActivityFinished(activity) && (
                    <button
                      type="button"
                      className={`${shared["btn-primary"]} ${shared["btn--sm"]}`}
                      onClick={() => handleOpen(activity)}
                      disabled={activity.id == null || deletingId !== null}
                    >
                      <ClipboardCheck size={16} aria-hidden="true" />
                      Registrar asistencia
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ActivityFormModal
        open={editing !== null}
        activity={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSubmit={handleUpdateActivity}
        showCallSection={false}
      />
    </div>
  );
}
