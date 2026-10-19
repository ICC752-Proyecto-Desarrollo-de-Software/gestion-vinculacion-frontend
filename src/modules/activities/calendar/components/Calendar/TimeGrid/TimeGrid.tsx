import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import type { CalendarSlot, CalendarView } from "@/modules/activities/calendar/types/types";
import { toKey } from "@/modules/activities/calendar/lib/date";
import type { Formats } from "@/modules/activities/calendar/lib/formats";
import {
  layoutLanes,
  layoutOverlaps,
  segmentsForDay,
  splitLanes,
  type NormalizedEvent,
} from "@/modules/activities/calendar/lib/events";
import { ALLDAY_CAP, GUTTER, HOUR_H } from "@/modules/activities/calendar/lib/metrics";
import { colorVars } from "@/modules/activities/calendar/lib/colors";
import EventPill from "../EventPill/EventPill";
import styles from "./TimeGrid.module.css";

export interface TimeGridProps {
  days: Date[];
  events: NormalizedEvent[];
  fmt: Formats;
  /** Drives the now-line; pass the output of useNow(). */
  now: Date;
  todayKey: string;
  /** "day" disables switching into the (only) day column. */
  view: CalendarView;
  onSlotClick?: (slot: CalendarSlot) => void;
  onOpenDay: (day: Date) => void;
  onOpenEvent: (ev: NormalizedEvent) => void;
  onOpenMore: (day: Date) => void;
}

/** Day/Week: a sticky header + all-day strip over a scrollable hour grid. */
export default function TimeGrid({
  days,
  events,
  fmt,
  now,
  todayKey,
  view,
  onSlotClick,
  onOpenDay,
  onOpenEvent,
  onOpenMore,
}: TimeGridProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const allDay = useMemo(
    () => splitLanes(layoutLanes(days.map(toKey), events, (e) => e.allDay), days.length, ALLDAY_CAP),
    [days, events]
  );

  const columns = useMemo(() => days.map((d) => layoutOverlaps(segmentsForDay(events, d))), [
    days,
    events,
  ]);

  // Scroll to a sensible hour when entering Day/Week
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const showsToday = days.some((d) => toKey(d) === todayKey);
    el.scrollTop = (showsToday ? Math.max(0, now.getHours() - 2) : 7) * HOUR_H;
    // only when the view changes, not on every date change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const gridTemplateColumns = `${GUTTER}px repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div ref={scrollerRef} className={styles["cal-tg"]}>
      <div className={styles["cal-tg__inner"]} style={{ minWidth: days.length > 1 ? 640 : 0 }}>
        <div className={styles["cal-tg__sticky"]}>
          <div className={styles["cal-tg__heads"]} style={{ gridTemplateColumns }}>
            <div />
            {days.map((d) => {
              const isToday = toKey(d) === todayKey;
              return (
                <button
                  key={toKey(d)}
                  type="button"
                  className={`${styles["cal-head"]}${isToday ? ` ${styles["cal-head--today"]}` : ""}`}
                  aria-label={fmt.dayLong.format(d)}
                  aria-current={isToday ? "date" : undefined}
                  onClick={() => onOpenDay(d)}
                  disabled={view === "day"}
                >
                  <span className={styles["cal-head__dow"]}>{fmt.weekdayShort.format(d)}</span>
                  <span className={styles["cal-head__num"]}>{d.getDate()}</span>
                </button>
              );
            })}
          </div>

          {allDay.rows > 0 && (
            <div
              className={styles["cal-allday"]}
              style={{ gridTemplateColumns, "--rows": allDay.rows } as CSSProperties}
            >
              <div />
              {days.map((d) => (
                <div
                  key={toKey(d)}
                  className={styles["cal-allday__cell"]}
                  onClick={
                    onSlotClick
                      ? () => onSlotClick({ date: new Date(d), allDay: true })
                      : undefined
                  }
                />
              ))}
              <div
                className={styles["cal-allday__lanes"]}
                style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
              >
                {allDay.visible.map((it) => (
                  <EventPill
                    key={it.ev.id}
                    item={it}
                    fmt={fmt}
                    onOpen={onOpenEvent}
                    style={{
                      gridColumn: `${it.startCol + 1} / span ${it.endCol - it.startCol + 1}`,
                      gridRow: it.lane + 1,
                    }}
                  />
                ))}
                {allDay.more.map((n, c) =>
                  n > 0 ? (
                    <button
                      key={`more-${c}`}
                      type="button"
                      className={styles["cal-more"]}
                      style={{ gridColumn: c + 1, gridRow: allDay.rows }}
                      onClick={() => onOpenMore(days[c]!)}
                    >
                      {n} more
                    </button>
                  ) : null
                )}
              </div>
            </div>
          )}
        </div>

        <div className={styles["cal-tg__body"]} style={{ gridTemplateColumns }}>
          <div className={styles["cal-tg__hours"]}>
            {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => (
              <span key={h} className={styles["cal-tg__hour"]} style={{ top: h * HOUR_H }}>
                {fmt.hour(h)}
              </span>
            ))}
          </div>
          {days.map((d, i) => {
            const isToday = toKey(d) === todayKey;
            return (
              <div
                key={toKey(d)}
                className={`${styles["cal-tg__col"]}${isToday ? ` ${styles["cal-tg__col--today"]}` : ""}`}
                onClick={
                  onSlotClick
                    ? (e) => {
                        if (e.target !== e.currentTarget) return;
                        const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                        const minutes = Math.min(1410, Math.max(0, Math.floor((y / HOUR_H) * 2) * 30));
                        onSlotClick({
                          date: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, minutes),
                          allDay: false,
                        });
                      }
                    : undefined
                }
              >
                {(columns[i] ?? []).map((p) => {
                  const h = ((p.endMin - p.startMin) / 60) * HOUR_H - 2;
                  const tall = h >= 44;
                  const range = `${fmt.time(p.ev.start)} – ${fmt.time(p.ev.end)}`;
                  return (
                    <button
                      key={p.ev.id}
                      type="button"
                      className={`${styles["cal-event"]}${tall ? "" : ` ${styles["cal-event--short"]}`}`}
                      style={{
                        ...colorVars(p.ev.color),
                        top: (p.startMin / 60) * HOUR_H + 1,
                        height: h,
                        left: `${(p.col / p.cols) * 100}%`,
                        width: `calc(${100 / p.cols}% - 2px)`,
                      }}
                      title={`${p.ev.title}, ${range}`}
                      onClick={() => onOpenEvent(p.ev)}
                    >
                      <span className={styles["cal-event__title"]}>{p.ev.title}</span>
                      {tall && <span className={styles["cal-event__time"]}>{range}</span>}
                    </button>
                  );
                })}
                {isToday && (
                  <div
                    className={styles["cal-now"]}
                    style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_H }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
