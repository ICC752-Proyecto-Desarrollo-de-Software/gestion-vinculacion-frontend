"use client";

import { useState } from "react";
import { parseLocal } from "@/lib/calendario/date";
import Calendar from "@/modules/calendario/components/Calendar/Calendar";
import MiniCalendar from "@/modules/calendario/components/MiniCalendar";
import TaskFormModal from "@/modules/calendario/TaskFormModal/TaskFormModal";
import NewTaskButton from "@/modules/calendario/TaskFormModal/NewTaskButton/NewTaskButton";
import { useCalendarState } from "@/modules/calendario/providers/calendar-store";
import { CalendarEvent, CalendarSlot } from "@/modules/calendario/types";

import "./page.css";

export default function CalendarioPage() {
  const { events, date, setEvents, setDate, canCreateTask } = useCalendarState();
  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });

  const openForm = (slot?: CalendarSlot) => {
    if (!canCreateTask) return;
    setForm({ open: true, slot });
  };

  const closeForm = () => setForm({ open: false });

  const createTask = (event: CalendarEvent) => {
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
      {canCreateTask && <NewTaskButton onClick={() => openForm()} />}

      <div className="calendar-page__content">
        <div className="calendar-page__side">
          <MiniCalendar events={events} date={date} onDateChange={setDate} />
        </div>
        <div className="calendar-page__main">
          <Calendar
            events={events}
            date={date}
            onDateChange={setDate}
            onSlotClick={canCreateTask ? openForm : undefined}
          />
        </div>
      </div>

      {canCreateTask && (
        <TaskFormModal
          open={form.open}
          slot={form.slot}
          onClose={closeForm}
          onSubmit={createTask}
        />
      )}
    </div>
  );
}
