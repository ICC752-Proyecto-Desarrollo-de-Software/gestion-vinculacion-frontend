"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/modules/auth/auth-provider";
import type { CalendarEvent } from "@/modules/calendario/types";

type Role = "laborante" | "coordinador";

type CalendarStoreValue = {
  role: Role;
  canCreateActivity: boolean;
  events: CalendarEvent[];
  date: Date;
  setEvents: React.Dispatch<React.SetStateAction<CalendarEvent[]>>;
  setDate: (date: Date) => void;
};

const DEFAULT_EVENTS: Record<Role, CalendarEvent[]> = {
  laborante: [
    { title: "Laboratorio Química", start: "2026-10-14", description: "Sesión 2" },
    { title: "Práctica de laboratorio", start: "2026-10-19", end: "2026-10-23" },
    { title: "Reunión académica", start: "2026-10-16T10:00", end: "2026-10-16T11:30" },
    { title: "Consulta docente", start: "2026-10-21" },
  ],
  coordinador: [
    { title: "Design review", start: "2026-10-14", description: "Walk through the new onboarding flow." },
    { title: "Launch sprint", start: "2026-10-19", end: "2026-10-23" },
    { title: "Sprint planning", start: "2026-10-16T10:00", end: "2026-10-16T11:30" },
    { title: "Dentist", start: "2026-10-21" },
    { title: "Team lunch", start: "2026-10-21" },
    { title: "Invoice run", start: "2026-10-21" },
  ],
};

const CalendarStoreContext = createContext<CalendarStoreValue | null>(null);

export function CalendarStateProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const role = (session?.role === "coordinador" ? "coordinador" : "laborante") as Role;
  const canCreateActivity = role === "coordinador";
  const [events, setEvents] = useState<CalendarEvent[]>(() => DEFAULT_EVENTS[role]);
  const [date, setDateState] = useState<Date>(() => new Date());

  useEffect(() => {
    setEvents(DEFAULT_EVENTS[role]);
    setDateState(new Date());
  }, [role]);

  const setDate = useCallback((nextDate: Date) => {
    setDateState(nextDate);
  }, []);

  const value = useMemo<CalendarStoreValue>(
    () => ({
      role,
      canCreateActivity,
      events,
      date,
      setEvents,
      setDate,
    }),
    [role, canCreateActivity, events, date, setDate]
  );

  return <CalendarStoreContext.Provider value={value}>{children}</CalendarStoreContext.Provider>;
}

export function useCalendarState() {
  const context = useContext(CalendarStoreContext);

  if (!context) {
    throw new Error("useCalendarState must be used within a CalendarStateProvider");
  }

  return context;
}
