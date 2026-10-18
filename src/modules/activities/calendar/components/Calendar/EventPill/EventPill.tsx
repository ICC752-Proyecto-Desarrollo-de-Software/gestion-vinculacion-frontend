import type { CSSProperties } from "react";
import type { Formats } from "@/modules/activities/calendar/lib/formats";
import type { LaneItem } from "@/modules/activities/calendar/lib/events";
import { colorVars } from "@/modules/activities/calendar/lib/colors";
import "./EventPill.css";

/** A month-cell / all-day-strip event: a bar spanning days, or a dot chip. */
export default function EventPill({
  item,
  fmt,
  style,
  onOpen,
}: {
  item: LaneItem;
  fmt: Formats;
  style: CSSProperties;
  onOpen: (ev: LaneItem["ev"]) => void;
}) {
  const { ev, bar, before, after } = item;
  const time = ev.allDay ? "" : fmt.time(ev.start);
  const cls = [
    "cal-pill",
    bar ? "cal-pill--bar" : "cal-pill--chip",
    before && "cal-pill--before",
    after && "cal-pill--after",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={cls}
      style={{ ...colorVars(ev.color), ...style }}
      title={time ? `${time} ${ev.title}` : ev.title}
      onClick={() => onOpen(ev)}
    >
      {!bar && <span className="cal-pill__dot" aria-hidden="true" />}
      {!bar && time && <span className="cal-pill__time">{time}</span>}
      <span className="cal-pill__title">{ev.title}</span>
    </button>
  );
}
