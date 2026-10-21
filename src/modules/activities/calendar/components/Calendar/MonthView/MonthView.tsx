import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CalendarSlot } from "@/modules/activities/calendar/types/types";
import { toKey } from "@/modules/activities/calendar/lib/date";
import { weekdayLabels, type Formats } from "@/modules/activities/calendar/lib/formats";
import { layoutLanes, splitLanes, type NormalizedEvent } from "@/modules/activities/calendar/lib/events";
import { LINE_H, NUM_H } from "@/modules/activities/calendar/lib/metrics";
import EventPill from "../EventPill/EventPill";
import styles from "./MonthView.module.css";

export interface MonthViewProps {
  /** The visible month, a multiple of 7 days starting on a week boundary. */
  days: Date[];
  /** Used to dim the days outside the current month. */
  cursor: Date;
  events: NormalizedEvent[];
  fmt: Formats;
  todayKey: string;
  weekStartsOn: number;
  onSlotClick?: (slot: CalendarSlot) => void;
  onOpenDay: (day: Date) => void;
  onOpenEvent: (ev: NormalizedEvent) => void;
  onOpenMore: (day: Date) => void;
}

/** The month grid: day cells plus an absolutely-positioned lane overlay so
 *  multi-day bars can span columns. */
export default function MonthView({
  days,
  cursor,
  events,
  fmt,
  todayKey,
  weekStartsOn,
  onSlotClick,
  onOpenDay,
  onOpenEvent,
  onOpenMore,
}: MonthViewProps) {
  const weeksRef = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(4); // event lines that fit in a cell
  const weekdays = useMemo(() => weekdayLabels(fmt, weekStartsOn), [fmt, weekStartsOn]);

  // How many event lines fit in a month cell (re-measured on resize)
  useEffect(() => {
    const el = weeksRef.current;
    if (!el) return;
    const measure = () => {
      const row = el.firstElementChild as HTMLElement | null;
      if (row) setCapacity(Math.max(1, Math.floor((row.clientHeight - NUM_H - 4) / LINE_H)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [days.length]);

  const rows = useMemo(
    () =>
      Array.from({ length: days.length / 7 }, (_, w) => {
        const rowDays = days.slice(w * 7, w * 7 + 7);
        const lanes = layoutLanes(rowDays.map(toKey), events, () => true);
        return { days: rowDays, ...splitLanes(lanes, 7, capacity) };
      }),
    [days, events, capacity]
  );

  return (
    <div className={styles["cal-month"]}>
      <div className={styles["cal-month__weekdays"]}>
        {weekdays.map((w) => (
          <div key={w} className={styles["cal-month__weekday"]}>
            {w}
          </div>
        ))}
      </div>
      <div
        ref={weeksRef}
        className={styles["cal-month__weeks"]}
        style={{ "--weeks": rows.length } as CSSProperties}
      >
        {rows.map((row) => (
          <div key={toKey(row.days[0]!)} className={styles["cal-week"]}>
            {row.days.map((d) => {
              const isToday = toKey(d) === todayKey;
              const outside = d.getMonth() !== cursor.getMonth();
              return (
                <div
                  key={toKey(d)}
                  className={`${styles["cal-cell"]}${outside ? ` ${styles["cal-cell--outside"]}` : ""}`}
                  onClick={
                    onSlotClick
                      ? () => onSlotClick({ date: new Date(d), allDay: true })
                      : undefined
                  }
                >
                  <button
                    type="button"
                    className={`${styles["cal-daynum"]}${isToday ? ` ${styles["cal-daynum--today"]}` : ""}`}
                    aria-label={fmt.dayLong.format(d)}
                    aria-current={isToday ? "date" : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDay(d);
                    }}
                  >
                    {d.getDate() === 1 ? fmt.monthDay.format(d) : d.getDate()}
                  </button>
                </div>
              );
            })}
            <div className={styles["cal-week__lanes"]}>
              {row.visible.flatMap((it) => {
                const cells: Array<{ item: typeof it; key: string; col: number }> = [];
                for (let col = it.startCol; col <= it.endCol; col++) {
                  cells.push({
                    item: {
                      ...it,
                      startCol: col,
                      endCol: col,
                      before: false,
                      after: false,
                      bar: true,
                    },
                    key: `${it.ev.id}-${col}`,
                    col,
                  });
                }

                return cells.map(({ item, key, col }) => (
                  <EventPill
                    key={key}
                    item={item}
                    fmt={fmt}
                    onOpen={onOpenEvent}
                    style={{
                      gridColumn: col + 1,
                      gridRow: item.lane + 1,
                    }}
                  />
                ));
              })}
              {row.more.map((n, c) =>
                n > 0 ? (
                  <button
                    key={`more-${c}`}
                    type="button"
                    className={styles["cal-more"]}
                    style={{ gridColumn: c + 1, gridRow: row.rows }}
                    onClick={() => onOpenMore(row.days[c]!)}
                  >
                    {n} more
                  </button>
                ) : null
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
