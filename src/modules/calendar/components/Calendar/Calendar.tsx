import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CalendarSlot, CalendarView } from "@/modules/calendar/types/types";
import type { Activity } from "@/modules/activities/types/activity";
import { addDays, fromKey, startOfWeek, toKey } from "@/modules/calendar/lib/date";
import { makeFormats } from "@/modules/calendar/lib/formats";
import {
  dayItemExtra,
  detailMeta,
  eventsOnDay,
  normalizeEvents,
  whenText,
  type NormalizedEvent,
} from "@/modules/calendar/lib/events";
import { useNow } from "@/modules/calendar/hooks/useNow";
import { GUTTER, HOUR_H, LINE_H, NUM_H } from "@/modules/calendar/lib/metrics";
import CalendarDetailsModal from "../CalendarDetailsModal/CalendarDetailsModal";
import MonthView from "./MonthView/MonthView";
import TimeGrid from "./TimeGrid/TimeGrid";
import styles from "./Calendar.module.css";
import shared from "@/styles/shared.module.css";

export type { CalendarSlot, CalendarView } from "@/modules/calendar/types/types";

export interface CalendarProps {
  events?: Activity[];
  /** Called when an empty part of a day is pressed, e.g. to open a "new activity" form. */
  onSlotClick?: (slot: CalendarSlot) => void;
  /** Uncontrolled initial view. */
  defaultView?: CalendarView;
  /** Controlled view (pair with onViewChange). */
  view?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** Uncontrolled initial date. Defaults to today. */
  initialDate?: Date;
  /** Controlled date (pair with onDateChange), e.g. to sync with a MiniCalendar. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  /** 0 = Sunday (default), 1 = Monday, ... */
  weekStartsOn?: number;
  locale?: string;
  /** Height of the calendar. Defaults to 100% of its parent (min 560px). */
  height?: number | string;
  /**
   * Zona de acciones del detalle de un evento (slot `actions` de
   * `CalendarDetailsModal`), p. ej. el estado de convocatoria del coordinador.
   * Se ignora en la vista de lista por día.
   */
  eventActions?: (ev: NormalizedEvent) => ReactNode;
  /**
   * Abre el detalle completo de un evento en el side sheet. Si se pasa, el
   * modal del evento muestra el botón «Ver detalle completo».
   */
  onOpenDetails?: (ev: NormalizedEvent) => void;
}

type ModalState =
  | { type: "event"; ev: NormalizedEvent; dayKey?: string }
  | { type: "day"; key: string }
  | null;

const NO_EVENTS: Activity[] = [];
const VIEWS: { id: CalendarView; label: string }[] = [
  { id: "day", label: "Día" },
  { id: "week", label: "Semana" },
  { id: "month", label: "Mes" },
];

export default function Calendar({
  events = NO_EVENTS,
  defaultView = "month",
  view: viewProp,
  onViewChange,
  onSlotClick,
  initialDate,
  date: dateProp,
  onDateChange,
  weekStartsOn = 0,
  locale = "es-CL",
  height = "100%",
  eventActions,
  onOpenDetails,
}: CalendarProps) {
  const now = useNow();
  const [innerDate, setInnerDate] = useState<Date>(() => initialDate ?? new Date());
  const [innerView, setInnerView] = useState<CalendarView>(defaultView);
  const [modal, setModal] = useState<ModalState>(null);
  const closeModal = useCallback(() => setModal(null), []);

  const view = viewProp ?? innerView;
  const date = dateProp ?? innerDate;
  const cursor = useMemo(() => fromKey(toKey(date)), [date]);
  const todayKey = toKey(now);

  const setDate = (d: Date) => {
    setInnerDate(d);
    onDateChange?.(d);
  };
  const setView = (v: CalendarView) => {
    setInnerView(v);
    onViewChange?.(v);
  };

  const fmt = useMemo(() => makeFormats(locale), [locale]);
  const evs = useMemo(() => normalizeEvents(events), [events]);

  /* ---- which days are on screen ---- */
  const days = useMemo(() => {
    if (view === "day") return [cursor];
    if (view === "week") {
      const s = startOfWeek(cursor, weekStartsOn);
      return Array.from({ length: 7 }, (_, i) => addDays(s, i));
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() - weekStartsOn + 7) % 7;
    const inMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((offset + inMonth) / 7); // 4–6 rows, like Google Calendar
    return Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i - offset));
  }, [view, cursor, weekStartsOn]);

  /* ---- navigation ---- */
  const shift = (dir: 1 | -1) => {
    if (view === "month") {
      const y = cursor.getFullYear();
      const m = cursor.getMonth() + dir;
      const last = new Date(y, m + 1, 0).getDate();
      setDate(new Date(y, m, Math.min(cursor.getDate(), last)));
    } else {
      setDate(addDays(cursor, view === "week" ? 7 * dir : dir));
    }
  };
  const openDay = (d: Date) => {
    setDate(d);
    setView("day");
  };
  const openEvent = (ev: NormalizedEvent) => setModal({ type: "event", ev });
  const openMore = (d: Date) => setModal({ type: "day", key: toKey(d) });

  const rootStyle = {
    height,
    "--cal-hour": `${HOUR_H}px`,
    "--cal-line": `${LINE_H}px`,
    "--cal-num": `${NUM_H}px`,
    "--cal-gutter": `${GUTTER}px`,
  } as CSSProperties;

  const title =
    view === "month"
      ? fmt.monthYear.format(cursor)
      : view === "week"
        ? fmt.range(days[0]!, days[6]!)
        : fmt.dayTitle.format(cursor);

  /* ---- modal data (consts so TypeScript keeps narrowing inside callbacks) ---- */
  const eventModal = modal?.type === "event" ? modal : null;
  const dayModal = modal?.type === "day" ? modal : null;
  const backKey = eventModal?.dayKey;
  const dayKey = dayModal?.key;
  const when = eventModal ? whenText(eventModal.ev, fmt) : null;

  return (
    <section
      className={`${shared["card"]} ${styles.cal}${onSlotClick ? ` ${styles["cal--clickable"]}` : ""}`}
      style={rootStyle}
      aria-label="Calendar"
    >
      <header className={styles.cal__toolbar}>
        <div className={styles.cal__nav}>
          <button type="button" className={styles.cal__today} onClick={() => setDate(new Date())}>
            Hoy
          </button>
          <button
            type="button"
            className={styles.cal__arrow}
            onClick={() => shift(-1)}
            aria-label={`Previous ${view}`}
          >
            <ChevronLeft size={18}/>
          </button>
          <button
            type="button"
            className={styles.cal__arrow}
            onClick={() => shift(1)}
            aria-label={`Next ${view}`}
          >
            <ChevronRight size={18}/>
          </button>
        </div>
        <h2 className={styles.cal__title} aria-live="polite">
          {title}
        </h2>
        <div className={styles.cal__views} role="group" aria-label="Calendar view">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={styles.cal__view}
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
      </header>

      {view === "month" ? (
        <MonthView
          days={days}
          cursor={cursor}
          events={evs}
          fmt={fmt}
          todayKey={todayKey}
          weekStartsOn={weekStartsOn}
          onSlotClick={onSlotClick}
          onOpenDay={openDay}
          onOpenEvent={openEvent}
          onOpenMore={openMore}
        />
      ) : (
        <TimeGrid
          days={days}
          events={evs}
          fmt={fmt}
          now={now}
          todayKey={todayKey}
          view={view}
          onSlotClick={onSlotClick}
          onOpenDay={openDay}
          onOpenEvent={openEvent}
          onOpenMore={openMore}
        />
      )}

      {eventModal && when ? (
        <CalendarDetailsModal
          open
          onClose={closeModal}
          noun="actividad"
          accent={eventModal.ev.color}
          focusKey={`e${eventModal.ev.id}`}
          heading={eventModal.ev.title}
          headingTag={when.time || undefined}
          meta={detailMeta(eventModal.ev, fmt)}
          description={eventModal.ev.description}
          actions={eventActions ? eventActions(eventModal.ev) : undefined}
          onOpenDetails={
            onOpenDetails
              ? () => {
                  // Cierra este modal antes de montar el side sheet encima.
                  closeModal();
                  onOpenDetails(eventModal.ev);
                }
              : undefined
          }
          onBack={backKey ? () => setModal({ type: "day", key: backKey }) : undefined}
        />
      ) : dayKey !== undefined ? (
        <CalendarDetailsModal
          open
          onClose={closeModal}
          noun="actividad"
          focusKey={`d${dayKey}`}
          heading={fmt.dayLongTitle.format(fromKey(dayKey))}
          items={eventsOnDay(evs, dayKey).map((e) => ({
            id: e.id,
            title: e.title,
            color: e.color,
            extra: dayItemExtra(e, fmt),
            payload: e,
          }))}
          onOpenItem={(item) => {
            if (onOpenDetails) {
              closeModal();
              onOpenDetails(item.payload);
            } else {
              setModal({ type: "event", ev: item.payload, dayKey });
            }
          }}
        />
      ) : null}
    </section>
  );
}
