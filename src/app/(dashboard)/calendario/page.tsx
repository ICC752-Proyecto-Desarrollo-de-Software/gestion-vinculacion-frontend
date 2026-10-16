"use client";

import { useState } from "react";
import { parseLocal } from "@/lib/calendario/date";
import Calendar from "@/modules/calendario/components/Calendar/Calendar";
import MiniCalendar from "@/modules/calendario/components/MiniCalendar";
import ActivityFormModal from "@/modules/calendario/components/ActivityFormModal/ActivityFormModal";

import { useCalendarState } from "@/modules/calendario/providers/calendar-store";
import { CalendarEvent, CalendarSlot } from "@/modules/calendario/types";

import "./page.css";
import NewActivityButton from "@/modules/calendario/components/NewActivityButton/NewActivityButton";

export default function CalendarioPage() {
  const { events, date, setEvents, setDate, canCreateActivity } = useCalendarState();
  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });

  const openForm = (slot?: CalendarSlot) => {
    if (!canCreateActivity) return;
    setForm({ open: true, slot });
  };

  const closeForm = () => setForm({ open: false });

  const createActivity = (event: CalendarEvent) => {
    setEvents((prev) => [...prev, event]);
    setDate(parseLocal(event.start));
    closeForm();
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Calendario
      </h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Vista de calendario y programación académica.
      </p>
      {canCreateActivity && <NewActivityButton onClick={() => openForm()} />}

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
          onSubmit={createActivity}
        />
      )}
    </div>
  );
}
