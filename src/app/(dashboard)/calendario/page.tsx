"use client";

import { useState } from "react";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { NormalizedEvent } from "@/modules/calendar/lib/events";
import type { Activity } from "@/modules/activities/types/activity";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { useActivityDetail } from "@/modules/activities/providers/activity-detail-provider";
import { parseLocal } from "@/modules/calendar/lib/date";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import { hasStatus } from "@/lib/api";
import { applicationCallsApi, type ApplicationCallDraft } from "@/modules/application-calls/api";
import { useApplicationCalls } from "@/modules/application-calls/hooks/useApplicationCalls";
import CallDetailActions from "@/modules/application-calls/components/CallDetailActions/CallDetailActions";
import ConvocatoriaFormModal from "@/modules/application-calls/components/ConvocatoriaFormModal/ConvocatoriaFormModal";
import NewActivityButton from "@/modules/calendar/components/NewActivityButton/NewActivityButton";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import Calendar from "@/modules/calendar/components/Calendar/Calendar";
import ActivityFormModal from "@/modules/calendar/components/ActivityFormModal/ActivityFormModal";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

/** Aviso no bloqueante bajo el título (éxito parcial / duplicado). */
type Notice = { tone: "warning" | "error"; text: string };

const CALL_LIST_ERROR_TEXT =
  "No se pudo cargar el estado de convocatorias del calendario.";

export default function CalendarioPage() {
  // Detalle de actividad: side sheet sobre esta página (no navega a otra ruta).
  const { openActivityDetail } = useActivityDetail();
  // Vista: solo la fecha visible; los datos salen del dominio.
  const { date, setDate } = useCalendarState();
  const { activities, loading, error, createActivity } = useActivities(monthWindow(date));

  // El rol se consulta en la página (capa app), no dentro de la vista.
  const { session, user } = useAuth();
  const canCreateActivity = session?.role === "coordinador";

  // Convocatorias del coordinador (Map activity_id → convocatoria).
  const {
    byActivity,
    refresh: refreshCalls,
    error: callsError,
  } = useApplicationCalls(canCreateActivity ? "coordinador" : null);

  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  // Modal para abrir convocatoria sobre una actividad ya creada (Fase 2).
  const [callForm, setCallForm] = useState<{
    open: boolean;
    activity?: { id: string; title: string };
  }>({ open: false });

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
        await refreshCalls();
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

  /** Acciones de convocatoria en el detalle de un evento (solo coordinador). */
  const renderEventActions = (ev: NormalizedEvent) => {
    if (callsError) {
      return <span className={styles["page__call-error"]}>{CALL_LIST_ERROR_TEXT}</span>;
    }
    return (
      <CallDetailActions
        call={byActivity.get(String(ev.id))}
        onOpen={() =>
          setCallForm({
            open: true,
            activity: { id: String(ev.id), title: ev.title },
          })
        }
      />
    );
  };

  /** Crea la convocatoria de `callForm.activity`; propaga errores al modal. */
  const handleCreateCall = async (degreeIds: number[] | null) => {
    if (!user || !callForm.activity) {
      throw new Error("Sesión requerida para abrir una convocatoria.");
    }
    await applicationCallsApi.create(user, {
      activityId: callForm.activity.id,
      degreeIds: degreeIds ?? [],
    });
    await refreshCalls();
  };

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

      {canCreateActivity && (
        <div className={styles["create__button"]}>
          <NewActivityButton onClick={() => openForm()} />
        </div>
      )}

      <div className={styles["page__content"]}>
        <div className={styles["page__side"]}>
          <MiniCalendar
            events={activities}
            date={date}
            onDateChange={setDate}
            onOpenDetails={openDetails}
          />
        </div>
        <div className={styles["page__main"]}>
          <Calendar
            events={activities}
            date={date}
            onDateChange={setDate}
            onSlotClick={canCreateActivity ? openForm : undefined}
            eventActions={canCreateActivity ? renderEventActions : undefined}
            onOpenDetails={openDetails}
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

      {canCreateActivity && (
        <ConvocatoriaFormModal
          open={callForm.open}
          activity={callForm.activity ?? null}
          onClose={() => setCallForm({ open: false })}
          onSubmit={handleCreateCall}
        />
      )}
    </>
  );
}
