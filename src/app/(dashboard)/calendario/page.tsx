"use client";

import { useState } from "react";
import { parseLocal } from "@/lib/calendario/date";
import Calendar from "@/modules/calendario/Calendar/Calendar";
import MiniCalendar from "@/modules/calendario/MiniCalendar";
import TaskFormModal from "@/modules/calendario/TaskFormModal/TaskFormModal";
import NewTaskButton from "@/modules/calendario/TaskFormModal/NewTaskButton/NewTaskButton";
import { CalendarEvent, CalendarSlot } from "@/modules/calendario/types";

import "./page.css";

const MOCK_INITIAL_EVENTS: CalendarEvent[] = [
  { title: "Design review", start: "2026-10-14", description: "Walk through the new onboarding flow."},
  { title: "Launch sprint", start: "2026-10-19", end: "2026-10-23" }, // spans each day
  { title: "Sprint planning", start: "2026-10-16T10:00", end: "2026-10-16T11:30" },
  { title: "Dentist", start: "2026-10-21" },
  { title: "Team lunch", start: "2026-10-21" },
  { title: "Invoice run", start: "2026-10-21" }, // 3 tasks → first one + "+2"
];

export default function CalendarioPage() {
  const [events, setEvents] = useState<CalendarEvent[]>(MOCK_INITIAL_EVENTS);
  const [date, setDate] = useState(() => new Date());
  const [form, setForm] = useState<{ open: boolean; slot?: CalendarSlot }>({ open: false });

  // From the button there is no slot; from a calendar press there is
  const openForm = (slot?: CalendarSlot) => setForm({ open: true, slot });
  const closeForm = () => setForm({ open: false });

  const createTask = (event: CalendarEvent) => {
    setEvents((prev) => [...prev, event]);
    setDate(parseLocal(event.start)); // jump to the new task so it is visible right away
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
      <NewTaskButton onClick={() => openForm()} />


      <div className="calendar-page__content">
        <div className="calendar-page__side">
          <MiniCalendar 
            events={events} 
            date={date} 
            onDateChange={setDate} 
          />
        </div>
        <div className="calendar-page__main">
          <Calendar 
            events={events} 
            date={date} 
            onDateChange={setDate} 
            onSlotClick={openForm} 
          />
        </div>
      </div>

      <TaskFormModal 
        open={form.open} 
        slot={form.slot} 
        onClose={closeForm} 
        onSubmit={createTask} 
      />
    </div>
  );
}
