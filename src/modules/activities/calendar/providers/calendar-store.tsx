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
import { useAuth } from "@/modules/auth/providers/auth-provider";
import type { CalendarEvent } from "@/modules/activities/calendar/types/types";
import { parseLocal } from "@/modules/activities/calendar/lib/date";
import {
  createCalendarEvent,
  getCalendarEvents,
  mapCalendarToBackendCreate,
} from "@/lib/api";

type Role = "laborante" | "coordinador";

type CalendarStoreValue = {
  role: Role;
  canCreateActivity: boolean;
  events: CalendarEvent[];
  date: Date;
  setEvents: React.Dispatch<React.SetStateAction<CalendarEvent[]>>;
  setDate: (date: Date) => void;
  loading: boolean;
  error: string | null;
  createActivity: (event: CalendarEvent) => Promise<void>;
  refreshEvents: () => Promise<void>;
};

const CalendarStoreContext = createContext<CalendarStoreValue | null>(null);

export function CalendarStateProvider({ children }: { children: ReactNode }) {
  const { user, session } = useAuth();
  const role = (session?.role === "coordinador" ? "coordinador" : "laborante") as Role;
  const canCreateActivity = role === "coordinador";
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [date, setDateState] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const year = date.getFullYear();
      const month = date.getMonth();
      const timeMin = new Date(year, month - 1, 1).toISOString();
      const timeMax = new Date(year, month + 2, 0, 23, 59, 59).toISOString();

      const backendEvents = await getCalendarEvents(user, {
        timeMin,
        timeMax,
        maxResults: 250,
      });
      setEvents(backendEvents);
    } catch (err: unknown) {
      console.error("Error al cargar eventos del calendario:", err);
      const msg =
        err instanceof Error ? err.message : "No se pudieron cargar los eventos del calendario.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [user, date.getFullYear(), date.getMonth()]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const setDate = useCallback((nextDate: Date) => {
    setDateState(nextDate);
  }, []);

  const createActivity = useCallback(
    async (event: CalendarEvent) => {
      if (!user) return;
      setError(null);
      const payload = mapCalendarToBackendCreate(event, user.email || undefined);
      const createdEvent = await createCalendarEvent(user, payload);
      setEvents((prev) => [...prev, createdEvent]);
      setDateState(parseLocal(createdEvent.start));
    },
    [user]
  );

  const refreshEvents = useCallback(async () => {
    await fetchEvents();
  }, [fetchEvents]);

  const value = useMemo<CalendarStoreValue>(
    () => ({
      role,
      canCreateActivity,
      events,
      date,
      setEvents,
      setDate,
      loading,
      error,
      createActivity,
      refreshEvents,
    }),
    [
      role,
      canCreateActivity,
      events,
      date,
      setDate,
      loading,
      error,
      createActivity,
      refreshEvents,
    ]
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
