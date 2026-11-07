"use client";

import { useMemo, useState } from "react";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { parseLocal } from "@/modules/calendar/lib/date";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { hasStatus } from "@/lib/api";
import { applicationCallsApi, type ApplicationCallDraft } from "@/modules/application-calls/api";
import Calendar from "@/modules/calendar/components/Calendar/Calendar";
import ActivityFormModal from "@/modules/calendar/components/ActivityFormModal/ActivityFormModal";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import type { NormalizedEvent } from "@/modules/calendar/lib/events";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Aviso no bloqueante bajo el título (éxito parcial / duplicado). */
type Notice = { tone: "warning" | "error"; text: string };

const CALL_LIST_ERROR_TEXT = "No se pudo cargar el estado de convocatorias del calendario.";

export default function CalendarioPage() {
  const { openActivityDetail } = useActivityDetail();
  const { date, setDate } = useCalendarState();
  const { activities, loading, error, createActivity } = useActivities(monthWindow(date));
  const { session, user } = useAuth();
  const canCreateActivity = session?.role === "coordinador";

  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const openForm = (slot?: CalendarSlot) => {
    if (!canCreateActivity) return;
    setActionError(null);
    setNotice(null);
    setForm({ open: true, slot });
  };

  const closeForm = () => setForm({ open: false });

  /** Abre el detalle completo de la actividad en el side sheet. */
  const openDetails = (ev: NormalizedEvent) => {
    openActivityDetail(ev.id);
  };

  /**
   * Secuencia obligatoria: primero la actividad (necesita existir en el
   * backend para poder convocarla) y recién entonces la convocatoria.
   * Si el segundo paso falla, la actividad NO se revoca: solo se avisa.
   */
  const handleCreateActivity = async (event: Activity, callDraft?: ApplicationCallDraft) => {
    try {
      setActionError(null);
      setNotice(null);
      const created = await createActivity(event);
      // Llevar la vista al mes de la actividad recién creada
      setDate(parseLocal(created.start));
      closeForm();

      if (!callDraft) return;

      const partialFailure: Notice = {
        tone: "warning",
        text:
          "Actividad creada, no se pudo abrir la convocatoria — " +
          "puedes añadirla desde los detalles de la actividad.",
      };

      if (!user || !created.id) {
        setNotice(partialFailure);
        return;
      }

      try {
        await applicationCallsApi.create(user, {
          activityId: String(created.id),
          degreeIds: callDraft.degreeIds,
        });
      } catch (err: unknown) {
        console.error("Error al abrir la convocatoria:", err);
        if (hasStatus(err, 409)) {
          setNotice({
            tone: "error",
            text:
              err instanceof Error
                ? err.message
                : "La actividad ya tiene una convocatoria registrada.",
          });
        } else {
          setNotice(partialFailure);
        }
      }
    } catch (err: unknown) {
      console.error("Error al crear actividad:", err);
      const msg =
        err instanceof Error ? err.message : "Error al crear la actividad.";
      setActionError(msg);
      alert(msg);
    }
  };

  const proximas = useMemo(() => {
    const ahora = Date.now();
    return activities
      .filter((activity) => new Date(activity.start).getTime() >= ahora)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [activities]);

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className={shared["page__title"]}>
            Calendario
          </h1>
        </div>
        {loading && (
          <span className="text-xs text-zinc-500 animate-pulse">
            Sincronizando actividades…
          </span>
        )}
      </div>

      {(error || actionError) && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
          {error || actionError}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`${styles.page__notice} ${
            notice.tone === "error" ? styles["page__notice--error"] : styles["page__notice--warning"]
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            className={styles.page__noticeClose}
            onClick={() => setNotice(null)}
            aria-label="Descartar aviso"
          >
            ×
          </button>
        </div>
      )}

      <div className={styles["page__content"]}>
        <div className={styles["page__main"]}>
          <Calendar
            events={activities}
            date={date}
            onDateChange={setDate}
            onSlotClick={canCreateActivity ? openForm : undefined}
            onOpenDetails={openDetails}
            onCreateActivity={canCreateActivity ? () => openForm() : undefined}
          />
        </div>
      </div>

      {canCreateActivity && (
        <ActivityFormModal
          open={form.open}
          slot={form.slot}
          onClose={closeForm}
          onSubmit={handleCreateActivity}
          showCallSection={canCreateActivity}
        />
      )}
    </>
  );
}
