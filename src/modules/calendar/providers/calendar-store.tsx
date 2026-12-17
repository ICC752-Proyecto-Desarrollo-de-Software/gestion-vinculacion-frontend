"use client";

/**
 * Estado de navegación de la vista del calendario: el mes visible.
 *
 * Los datos de las actividades **no** viven aquí: se consultan con
 * `useActivities` (módulo `activities`). Este contexto solo coordina la fecha
 * entre el `MiniCalendar` y la grilla, y por eso no depende de `auth` ni del
 * backend.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type CalendarStoreValue = {
  /** Fecha visible (el día elegido dentro del mes en curso). */
  date: Date;
  /** Cambia la fecha visible (la reconsulta de actividades la hace el caller). */
  setDate: (nextDate: Date) => void;
};

const CalendarStoreContext = createContext<CalendarStoreValue | null>(null);

export function CalendarStateProvider({ children }: { children: ReactNode }) {
  const [date, setDateState] = useState<Date>(() => new Date());

  const setDate = useCallback((nextDate: Date) => {
    setDateState(nextDate);
  }, []);

  const value = useMemo<CalendarStoreValue>(
    () => ({ date, setDate }),
    [date, setDate]
  );

  return (
    <CalendarStoreContext.Provider value={value}>
      {children}
    </CalendarStoreContext.Provider>
  );
}

export function useCalendarState() {
  const context = useContext(CalendarStoreContext);

  if (!context) {
    throw new Error("useCalendarState must be used within a CalendarStateProvider");
  }

  return context;
}
