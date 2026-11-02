/* Event normalization and layout algorithms. Pure functions, easy to test. */

import type { Activity } from "@/modules/activities/types/activity";
import { EVENT_COLORS } from "./colors";
import { fromKey, parseLocal, toKey } from "./date";
import type { Formats } from "./formats";

/** A Activity with resolved dates, color and day keys. */
export interface NormalizedEvent {
  id: string | number;
  title: string;
  description?: string;
  color: string;
  allDay: boolean;
  start: Date;
  /** Timed: exclusive end instant. All-day: the (inclusive) last day at 00:00. */
  end: Date;
  startKey: string;
  /** Last calendar day the event touches, "YYYY-MM-DD". */
  endKey: string;
  location?: string;
  attendees?: string[];
  htmlLink?: string;
}

export interface LaneItem {
  ev: NormalizedEvent;
  startCol: number;
  endCol: number;
  lane: number;
  before: boolean; // continues from the previous row
  after: boolean; // continues into the next row
  bar: boolean; // drawn as a bar (all-day / multi-day) instead of a dot chip
}

export interface Seg {
  ev: NormalizedEvent;
  startMin: number;
  endMin: number;
}

export interface Placed extends Seg {
  col: number;
  cols: number;
}

export function normalizeEvents(events: Activity[]): NormalizedEvent[] {
  return events
    .map((e, i): NormalizedEvent => {
      const allDay = !e.start.includes("T");
      const start = parseLocal(e.start);
      let end = e.end ? parseLocal(e.end) : new Date(start);
      if (allDay && end < start) end = new Date(start);
      if (!allDay && (!e.end || end <= start)) end = new Date(start.getTime() + 60 * 60000);
      const lastInstant = allDay ? end : new Date(end.getTime() - 1);
      return {
        id: e.id ?? i,
        title: e.title,
        description: e.description,
        color: e.color || EVENT_COLORS[i % EVENT_COLORS.length]!,
        allDay,
        start,
        end,
        startKey: toKey(start),
        endKey: toKey(lastInstant),
        location: e.location,
        attendees: e.attendees,
        htmlLink: e.htmlLink,
      };
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
}

/** Events covering the given "YYYY-MM-DD" day, all-day first. */
export function eventsOnDay(events: NormalizedEvent[], key: string): NormalizedEvent[] {
  return events
    .filter((e) => e.startKey <= key && key <= e.endKey)
    .sort(
      (a, b) =>
        Number(b.allDay) - Number(a.allDay) || a.start.getTime() - b.start.getTime()
    );
}

/**
 * Places events on a row of day columns (a month week, or the all-day strip).
 * Multi-day events become bars spanning columns; every event gets a "lane" (line).
 */
export function layoutLanes(
  keys: string[],
  events: NormalizedEvent[],
  pick: (e: NormalizedEvent) => boolean
): LaneItem[] {
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;
  const items: LaneItem[] = events
    .filter((e) => pick(e) && e.startKey <= last && e.endKey >= first)
    .map((ev) => {
      const before = ev.startKey < first;
      const after = ev.endKey > last;
      return {
        ev,
        before,
        after,
        startCol: before ? 0 : keys.indexOf(ev.startKey),
        endCol: after ? keys.length - 1 : keys.indexOf(ev.endKey),
        lane: 0,
        bar: ev.allDay || ev.startKey !== ev.endKey,
      };
    });

  items.sort(
    (a, b) =>
      Number(b.bar) - Number(a.bar) ||
      a.startCol - b.startCol ||
      b.endCol - b.startCol - (a.endCol - a.startCol) ||
      a.ev.start.getTime() - b.ev.start.getTime()
  );

  const taken: boolean[][] = [];
  for (const it of items) {
    for (let lane = 0; ; lane++) {
      const row = taken[lane] ?? (taken[lane] = []);
      let free = true;
      for (let c = it.startCol; c <= it.endCol; c++) {
        if (row[c]) {
          free = false;
          break;
        }
      }
      if (free) {
        for (let c = it.startCol; c <= it.endCol; c++) row[c] = true;
        it.lane = lane;
        break;
      }
    }
  }
  return items;
}

/** Keeps what fits in `capacity` lines; the rest is counted per day as "N more". */
export function splitLanes(items: LaneItem[], cols: number, capacity: number) {
  const total = items.reduce((m, i) => Math.max(m, i.lane + 1), 0);
  const more: number[] = new Array<number>(cols).fill(0);
  if (total <= capacity) return { visible: items, more, rows: total };

  const keep = Math.max(1, capacity - 1); // the last line is reserved for "N more"
  for (const it of items) {
    if (it.lane >= keep) for (let c = it.startCol; c <= it.endCol; c++) more[c] = (more[c] ?? 0) + 1;
  }
  return { visible: items.filter((i) => i.lane < keep), more, rows: keep + 1 };
}

/** Timed events of one day, clipped to that day, as minutes from midnight. */
export function segmentsForDay(events: NormalizedEvent[], day: Date): Seg[] {
  const key = toKey(day);
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  return events
    .filter((e) => !e.allDay && e.startKey <= key && key <= e.endKey)
    .map((ev) => {
      const startMin =
        ev.start.getTime() <= dayStart ? 0 : ev.start.getHours() * 60 + ev.start.getMinutes();
      const rawEnd =
        ev.end.getTime() >= dayEnd ? 1440 : ev.end.getHours() * 60 + ev.end.getMinutes();
      return { ev, startMin, endMin: Math.min(1440, Math.max(rawEnd, startMin + 30)) };
    });
}

/** Side-by-side columns for overlapping timed events. */
export function layoutOverlaps(segs: Seg[]): Placed[] {
  const sorted = [...segs].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = 0;

  const flush = () => {
    const cols = cluster.reduce((m, p) => Math.max(m, p.col + 1), 1);
    for (const p of cluster) p.cols = cols;
    out.push(...cluster);
    cluster = [];
  };

  for (const seg of sorted) {
    if (cluster.length && seg.startMin >= clusterEnd) flush();
    const used = new Set(cluster.filter((p) => p.endMin > seg.startMin).map((p) => p.col));
    let col = 0;
    while (used.has(col)) col++;
    cluster.push({ ...seg, col, cols: 1 });
    clusterEnd = cluster.length === 1 ? seg.endMin : Math.max(clusterEnd, seg.endMin);
  }
  if (cluster.length) flush();
  return out;
}

/** Human "when" lines for the event detail modal. */
export function whenText(
  ev: NormalizedEvent,
  f: Formats
): { date: string; time: string } {
  if (ev.allDay) {
    const n =
      Math.round((fromKey(ev.endKey).getTime() - fromKey(ev.startKey).getTime()) / 86400000) + 1;
    return {
      date: n > 1 ? f.range(ev.start, ev.end) : f.dayLong.format(ev.start),
      time: n > 1 ? `All day, ${n} days` : "All day",
    };
  }
  if (ev.startKey === ev.endKey) {
    return { date: f.dayLong.format(ev.start), time: `${f.time(ev.start)} – ${f.time(ev.end)}` };
  }
  return { date: `${f.dateTime.format(ev.start)} – ${f.dateTime.format(ev.end)}`, time: "" };
}

/** Meta líneas del modo detalle del modal: fecha + ubicación + asistentes. */
export function detailMeta(ev: NormalizedEvent, f: Formats): string[] {
  const { date } = whenText(ev, f);
  return [
    date,
    ev.location ? `📍 ${ev.location}` : undefined,
    ev.attendees && ev.attendees.length > 0 ? `👥 ${ev.attendees.join(", ")}` : undefined,
  ].filter(Boolean) as string[];
}

/** Texto derecho de una fila en la lista por día (hora / rango / todo el día). */
export function dayItemExtra(ev: NormalizedEvent, f: Formats): string {
  if (ev.startKey !== ev.endKey) return f.range(ev.start, ev.end);
  return ev.allDay ? "Todo el día" : f.time(ev.start);
}
