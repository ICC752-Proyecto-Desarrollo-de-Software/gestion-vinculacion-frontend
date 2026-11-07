import { useCallback, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus } from "lucide-react";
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
import CalendarDetailsModal from "@/modules/calendar/components/CalendarDetailsModal/CalendarDetailsModal";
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
   * Abre el detalle completo de un evento en el side sheet. Si se pasa, el
   * calendario salta directamente al detalle sin abrir una modal intermedia.
   */
  onOpenDetails?: (ev: NormalizedEvent) => void;
  /** Permite agregar una acción especial al header del calendario. */
  onCreateActivity?: () => void;
}

const NO_EVENTS: Activity[] = [];
const VIEWS: { id: CalendarView; label: string }[] = [
  { id: "day", label: "Día" },
  { id: "week", label: "Semana" },
  { id: "month", label: "Mes" },
];

type ModalState = { type: "item"; item: NormalizedEvent; dayKey?: string } | { type: "day"; key: string } | null;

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
  onOpenDetails,
  onCreateActivity,
}: CalendarProps) {
  const now = useNow();
  const [innerDate, setInnerDate] = useState<Date>(() => initialDate ?? new Date());
  const [innerView, setInnerView] = useState<CalendarView>(defaultView);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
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

  const byDay = useMemo(() => {
    const map: Record<string, NormalizedEvent[]> = {};
    for (const d of days) map[toKey(d)] = eventsOnDay(evs, toKey(d));
    return map;
  }, [days, evs]);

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
  const openEvent = (ev: NormalizedEvent) => {
    onOpenDetails?.(ev);
  };
  const openMore = (d: Date) => {
    setModal({ type: "day", key: toKey(d) });
  };

  const itemModal = modal?.type === "item" ? modal : null;
  const dayModal = modal?.type === "day" ? modal : null;
  const backKey = itemModal?.dayKey;
  const dayKey = dayModal?.key;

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
        <div className={styles.cal__views}>
          <div className={styles["cal__view-wrap"]}>
            <select
              className={styles.cal__view}
              aria-label="Calendar view"
              value={view}
              onFocus={() => setIsViewMenuOpen(true)}
              onBlur={() => setIsViewMenuOpen(false)}
              onMouseDown={() => setIsViewMenuOpen((open) => !open)}
              onChange={(event) => {
                setView(event.target.value as CalendarView);
                setIsViewMenuOpen(false);
              }}
            >
              {VIEWS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            {isViewMenuOpen ? (
              <ChevronUp className={styles["cal__view-chevron"]} size={14} />
            ) : (
              <ChevronDown className={styles["cal__view-chevron"]} size={14} />
            )}
          </div>
        </div>
        {onCreateActivity && (
          <button
            type="button"
            className={`${shared["btn-primary"]} ${shared["btn--icon"]} ${styles["cal__new-activity"]}`}
            onClick={onCreateActivity}
          >
            <Plus size={18} />
            <span>Crear Actividad</span>
          </button>
        )}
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

      {itemModal ? (
        <CalendarDetailsModal
          open
          onClose={closeModal}
          noun="actividad"
          accent={itemModal.item.color}
          focusKey={`t${itemModal.item.id}`}
          heading={itemModal.item.title}
          headingTag={whenText(itemModal.item, fmt).time || undefined}
          meta={detailMeta(itemModal.item, fmt)}
          description={itemModal.item.description}
          onOpenDetails={
            onOpenDetails
              ? () => {
                  closeModal();
                  onOpenDetails(itemModal.item);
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
          items={(byDay[dayKey] ?? []).map((t) => ({
            id: t.id,
            title: t.title,
            color: t.color,
            extra: dayItemExtra(t, fmt),
            payload: t,
          }))}
          onOpenItem={(item) => {
            if (onOpenDetails) {
              closeModal();
              onOpenDetails(item.payload);
            } else {
              setModal({ type: "item", item: item.payload, dayKey });
            }
          }}
        />
      ) : null}
    </section>
  );
}
