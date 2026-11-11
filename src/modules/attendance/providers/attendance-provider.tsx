"use client";

/**
 * Estado global del modal de registro de asistencia.
 *
 * Centraliza la actividad abierta en un solo contexto (mismo patrón que
 * `ActivityDetailProvider`): el modal se monta una sola vez en el layout del
 * dashboard y puede abrirse desde el panel o desde el detalle de una actividad.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import AttendanceModal from "../components/AttendanceModal/AttendanceModal";
import type { AttendanceActivityMeta } from "../types/attendance";

type AttendanceContextValue = {
  /** Actividad cuyo registro está abierto; `null` si el modal está cerrado. */
  activityId: string | null;
  /** Datos de encabezado que conoce el caller (título, fecha, estado). */
  activityMeta: AttendanceActivityMeta | null;
  /** Abre el registro de asistencia de la actividad indicada. */
  openAttendance: (activityId: string, meta?: AttendanceActivityMeta) => void;
  /** Cierra el registro de asistencia. */
  closeAttendance: () => void;
};

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export function AttendanceProvider({ children }: { children: ReactNode }) {
  const [activityId, setActivityId] = useState<string | null>(null);
  const [activityMeta, setActivityMeta] =
    useState<AttendanceActivityMeta | null>(null);

  const openAttendance = useCallback(
    (id: string, meta?: AttendanceActivityMeta) => {
      setActivityId(id);
      setActivityMeta(meta ?? null);
    },
    [],
  );

  const closeAttendance = useCallback(() => {
    setActivityId(null);
  }, []);

  const value = useMemo<AttendanceContextValue>(
    () => ({ activityId, activityMeta, openAttendance, closeAttendance }),
    [activityId, activityMeta, openAttendance, closeAttendance],
  );

  return (
    <AttendanceContext.Provider value={value}>
      {children}
      {/* Una sola instancia del modal, por encima de la página actual. */}
      <AttendanceModal
        open={activityId !== null}
        activityId={activityId}
        activityMeta={activityMeta}
        onClose={closeAttendance}
      />
    </AttendanceContext.Provider>
  );
}

export function useAttendanceModal() {
  const context = useContext(AttendanceContext);

  if (!context) {
    throw new Error(
      "useAttendanceModal must be used within an AttendanceProvider",
    );
  }

  return context;
}
