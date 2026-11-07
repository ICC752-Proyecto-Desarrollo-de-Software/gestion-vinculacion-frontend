"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Activity } from "@/modules/activities/types/activity";
import { fromKey, monthGrid, toKey } from "@/modules/calendar/lib/date";
import { makeFormats, weekdayLabels } from "@/modules/calendar/lib/formats";
import {
  dayItemExtra,
  detailMeta,
  eventsOnDay,
  normalizeEvents,
  whenText,
  type NormalizedEvent,
} from "@/modules/calendar/lib/events";
import { colorVars } from "@/modules/calendar/lib/colors";
import { useNow } from "@/modules/calendar/hooks/useNow";
import CalendarDetailsModal from "../CalendarDetailsModal/CalendarDetailsModal";
import styles from "./MiniCalendar.module.css";
import shared from "@/styles/shared.module.css";

export interface MiniCalendarProps {
  events?: Activity[];
  /** Controlled month cursor (pair with onDateChange), e.g. to follow a main calendar. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  /** Uncontrolled month on first render. Defaults to today. */
  initialDate?: Date;
  /** Called when the user clicks a day (in addition to the day-list modal). */
  onDayClick?: (date: Date) => void;
  /**
   * Abre el detalle completo de una actividad en el side sheet. Si se pasa,
   * el modal de detalle muestra el botón «Ver detalle completo».
   */
  onOpenDetails?: (ev: NormalizedEvent) => void;
  /** 0 = Sunday (default), 1 = Monday, ... */
  weekStartsOn?: number;
  locale?: string;
}

type ModalState = { type: "item"; item: NormalizedEvent; dayKey?: string } | { type: "day"; key: string } | null;

const NO_EVENTS: Activity[] = [];
const WEEKS = 6; // always render 6 rows so the height never jumps between months

/**
 * Compact month overview without activity chips: days that carry activities are
 * marked with a tinted circle behind the day number. Pressing a day opens
 * the list of that day's activities (and calls onDayClick if provided).
 */
export default function MiniCalendar({
  events = NO_EVENTS,
  date: dateProp,
  onDateChange,
  initialDate,
  onDayClick,
  onOpenDetails,
  weekStartsOn = 0,
  locale = "es-CL",
}: MiniCalendarProps) {
  const now = useNow();
  const [innerDate, setInnerDate] = useState(() => initialDate ?? new Date());
  const [modal, setModal] = useState<ModalState>(null);
  const closeModal = useCallback(() => setModal(null), []);

  const cursor = dateProp ?? innerDate;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = toKey(now);

  const fmt = useMemo(() => makeFormats(locale), [locale]);
  const evs = useMemo(() => normalizeEvents(events), [events]);
  const days = useMemo(
    () => monthGrid(year, month, weekStartsOn, WEEKS),
    [year, month, weekStartsOn]
  );
  const weekdays = useMemo(() => weekdayLabels(fmt, weekStartsOn), [fmt, weekStartsOn]);

  // Activities that cover each visible day (a multi-day activity appears in every day it spans)
  const byDay = useMemo(() => {
    const map: Record<string, NormalizedEvent[]> = {};
    for (const d of days) map[toKey(d)] = eventsOnDay(evs, toKey(d));
    return map;
  }, [days, evs]);

  const setDate = (d: Date) => {
    setInnerDate(d);
    onDateChange?.(d);
  };
  const shiftMonth = (delta: number) => setDate(new Date(year, month + delta, 1));

  const renderDay = (date: Date) => {
    const key = toKey(date);
    const dayItems = byDay[key] ?? [];
    const count = dayItems.length;
    const isToday = key === todayKey;
    const classes = [
      styles["m-cal__day"],
      date.getMonth() !== month && styles["m-cal__day--outside"],
      isToday && styles["m-cal__day--today"],
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        key={key}
        role="gridcell"
        className={classes}
        aria-current={isToday ? "date" : undefined}
        // the first activity's color tints the marker circle
        style={count ? colorVars(dayItems[0]!.color) : undefined}
      >
        <button
          type="button"
          className={`${styles["m-cal__num"]}${count ? ` ${styles["m-cal__num--marked"]}` : ""}`}
          aria-label={
            count
              ? `${fmt.dayLong.format(date)}, ${count} ${count === 1 ? "activity" : "activities"}`
              : fmt.dayLong.format(date)
          }
          onClick={() => {
            if (count === 1 && onOpenDetails) {
              onOpenDetails(dayItems[0]!);
              return;
            }

            setModal({ type: "day", key });
            onDayClick?.(new Date(date));
          }}
        >
          {date.getDate()}
        </button>
      </div>
    );
  };

  /* ---- modal data (consts so TypeScript keeps narrowing inside callbacks) ---- */
  const itemModal = modal?.type === "item" ? modal : null;
  const dayModal = modal?.type === "day" ? modal : null;
  const backKey = itemModal?.dayKey;
  const dayKey = dayModal?.key;

  return (
    <div className={`${shared["card"]} ${styles["m-cal"]}`}>
      <header className={styles["m-cal__header"]}>
        <button
          type="button"
          className={styles["m-cal__nav"]}
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
        >
          <ChevronLeft size={16}/>
        </button>
        <h2 className={styles["m-cal__title"]} aria-live="polite">
          {fmt.month.format(new Date(year, month, 1))}{" "}
          <span className={styles["m-cal__year"]}>{year}</span>
        </h2>
        <button
          type="button"
          className={styles["m-cal__nav"]}
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
        >
          <ChevronRight size={16}/>
        </button>
      </header>

      <div role="grid" aria-label={`${fmt.month.format(new Date(year, month, 1))} ${year}`}>
        <div role="row" className={`${styles["m-cal__week"]} ${styles["m-cal__weekdays"]}`}>
          {weekdays.map((w) => (
            <div key={w} role="columnheader" className={styles["m-cal__weekday"]}>
              {w}
            </div>
          ))}
        </div>
        {Array.from({ length: WEEKS }, (_, w) => (
          <div key={w} role="row" className={styles["m-cal__week"]}>
            {days.slice(w * 7, w * 7 + 7).map(renderDay)}
          </div>
        ))}
      </div>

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
                  // Cierra este modal antes de montar el side sheet encima.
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
    </div>
  );
}
