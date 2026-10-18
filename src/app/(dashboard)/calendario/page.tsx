"use client";

import { useState } from "react";

import { useCalendarState } from "@/modules/activities/calendar/providers/calendar-store";
import { CalendarEvent, CalendarSlot } from "@/modules/activities/calendar/types/types";

import "./page.css";
import NewActivityButton from "@/modules/activities/calendar/components/NewActivityButton/NewActivityButton";
import MiniCalendar from "@/modules/activities/calendar/components/MiniCalendar/MiniCalendar";
import Calendar from "@/modules/activities/calendar/components/Calendar/Calendar";
import ActivityFormModal from "@/modules/activities/calendar/components/ActivityFormModal/ActivityFormModal";

export default function CalendarioPage() {
  const {
    events,
    date,
    setDate,
    canCreateActivity,
    loading,
    error,
    createActivity,
  } = useCalendarState();
  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });
  const [actionError, setActionError] = useState<string | null>(null);

  const openForm = (slot?: CalendarSlot) => {
    if (!canCreateActivity) return;
    setActionError(null);
    setForm({ open: true, slot });
  };

  const closeForm = () => setForm({ open: false });

  const handleCreateActivity = async (event: CalendarEvent) => {
    try {
      setActionError(null);
      await createActivity(event);
      closeForm();
    } catch (err: unknown) {
      console.error("Error al crear actividad:", err);
      const msg =
        err instanceof Error ? err.message : "Error al programar la actividad en Google Calendar.";
      setActionError(msg);
      alert(msg);
    }
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Calendario
          </h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Vista de calendario y programación académica.
          </p>
        </div>
        {loading && (
          <span className="text-xs text-zinc-500 animate-pulse">
            Sincronizando con Google Calendar...
          </span>
        )}
      </div>

      {(error || actionError) && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
          {error || actionError}
        </div>
      )}

      {canCreateActivity && (
        <div className="mt-2">
          <NewActivityButton onClick={() => openForm()} />
        </div>
      )}

      <div className="calendar-page__content">
        <div className="calendar-page__side">
          <MiniCalendar events={events} date={date} onDateChange={setDate} />
        </div>
        <div className="calendar-page__main">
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
    </div>
  );
}
