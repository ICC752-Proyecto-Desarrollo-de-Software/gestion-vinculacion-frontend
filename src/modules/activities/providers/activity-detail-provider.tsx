"use client";

/**
 * Estado del side sheet de detalle de una actividad.
 *
 * Centraliza el id de la actividad abierta en un solo contexto (mismo patrón
 * que `calendar-store`): cualquier página/componente del dashboard llama a
 * `openActivityDetail(id)` y el panel se monta una sola vez, sin navegar a
 * una ruta propia.
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import ActivityDetailSheet from "@/modules/activities/components/ActivityDetailSheet/ActivityDetailSheet";

type ActivityDetailValue = {
  /** Id de la actividad cuyo detalle está abierto; `null` si el panel está cerrado. */
  activityId: string | null;
  /** Abre (o cambia a) la actividad indicada en el side sheet. */
  openActivityDetail: (id: string | number) => void;
  /** Cierra el side sheet. */
  closeActivityDetail: () => void;
};

const ActivityDetailContext = createContext<ActivityDetailValue | null>(null);

export function ActivityDetailProvider({ children }: { children: ReactNode }) {
  const [activityId, setActivityId] = useState<string | null>(null);

  const openActivityDetail = useCallback((id: string | number) => {
    setActivityId(String(id));
  }, []);

  const closeActivityDetail = useCallback(() => {
    setActivityId(null);
  }, []);

  const value = useMemo<ActivityDetailValue>(
    () => ({ activityId, openActivityDetail, closeActivityDetail }),
    [activityId, openActivityDetail, closeActivityDetail]
  );

  return (
    <ActivityDetailContext.Provider value={value}>
      {children}
      {/* El panel vive a nivel de layout: se pinta sobre la página actual. */}
      <ActivityDetailSheet
        activityId={activityId}
        onClose={closeActivityDetail}
      />
    </ActivityDetailContext.Provider>
  );
}

export function useActivityDetail() {
  const context = useContext(ActivityDetailContext);

  if (!context) {
    throw new Error(
      "useActivityDetail must be used within an ActivityDetailProvider"
    );
  }

  return context;
}
