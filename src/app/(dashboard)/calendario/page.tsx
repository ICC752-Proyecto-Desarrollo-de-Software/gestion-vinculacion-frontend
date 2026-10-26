"use client";

import { useState } from "react";
import { useCalendarState } from "@/modules/calendar/providers/calendar-store";
import type { CalendarSlot } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import { useActivities } from "@/modules/activities/hooks/useActivities";
import { monthWindow } from "@/modules/activities/lib/date";
import { parseLocal } from "@/modules/calendar/lib/date";
import { useAuth } from "@/modules/auth/providers/auth-provider";
import NewActivityButton from "@/modules/calendar/components/NewActivityButton/NewActivityButton";
import MiniCalendar from "@/modules/calendar/components/MiniCalendar/MiniCalendar";
import Calendar from "@/modules/calendar/components/Calendar/Calendar";
import ActivityFormModal from "@/modules/calendar/components/ActivityFormModal/ActivityFormModal";

import styles from "./page.module.css";
import shared from "@/styles/shared.module.css";

export default function CalendarioPage() {
  // Vista: solo la fecha visible; los datos salen del dominio.
  const { date, setDate } = useCalendarState();
  const { events, loading, error, createActivity } = useActivities(monthWindow(date));
  
  // El rol se consulta en la página (capa app), no dentro de la vista.
  const { session } = useAuth();
  const canCreateActivity = session?.role === "coordinador";

  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });
  const [actionError, setActionError] = useState<string | null>(null);

  const openForm = (slot?: CalendarSlot) => {
    if (!canCreateActivity) return;
    setActionError(null);
    setForm({ open: true, slot });
  };

  const closeForm = () => setForm({ open: false });

  const handleCreateActivity = async (event: Activity) => {
    try {
      setActionError(null);
      const created = await createActivity(event);
      // Llevar la vista al mes de la actividad recién creada
      setDate(parseLocal(created.start));
      closeForm();
    } catch (err: unknown) {
      console.error("Error al crear actividad:", err);
      const msg =
        err instanceof Error ? err.message : "Error al crear la actividad.";
      setActionError(msg);
      alert(msg);
    }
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

      {canCreateActivity && (
        <div className="mt-4">
          <NewActivityButton onClick={() => openForm()} />
        </div>
      )}

      <div className={styles["page__content"]}>
        <div className={styles["page__side"]}>
          <MiniCalendar events={events} date={date} onDateChange={setDate} />
        </div>
        <div className={styles["page__main"]}>
          <Calendar
            events={events}
            date={date}
            onDateChange={setDate}
            onSlotClick={canCreateActivity ? openForm : undefined}
          />
        </div>
      </div>

      {canCreateActivity && (
        <ActivityFormModal
          open={form.open}
          slot={form.slot}
          onClose={closeForm}
          onSubmit={handleCreateActivity}
        />
      )}
    </>
  );
}
