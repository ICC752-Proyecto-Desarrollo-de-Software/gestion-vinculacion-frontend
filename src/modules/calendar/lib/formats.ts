/* Intl-based text formatting, shared by Calendar and MiniCalendar. */

type RangeFormatter = Intl.DateTimeFormat & {
  formatRange?: (a: Date, b: Date) => string;
};

export function makeFormats(locale: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o);
  const dateShort = f({ month: "short", day: "numeric", year: "numeric" }) as RangeFormatter;
  const timeHr = f({ hour: "numeric" });
  const timeMin = f({ hour: "numeric", minute: "2-digit" });
  return {
    month: f({ month: "long" }),
    monthYear: f({ month: "long", year: "numeric" }),
    dayTitle: f({ month: "long", day: "numeric", year: "numeric" }),
    weekdayShort: f({ weekday: "short" }),
    dayLong: f({ weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    monthDay: f({ month: "short", day: "numeric" }),
    dateTime: f({ month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
    dateShort,
    range: (a: Date, b: Date) =>
      dateShort.formatRange
        ? dateShort.formatRange(a, b)
        : `${dateShort.format(a)} – ${dateShort.format(b)}`,
    hour: (h: number) => timeHr.format(new Date(2000, 0, 1, h)),
    time: (d: Date) => (d.getMinutes() ? timeMin : timeHr).format(d),
  };
}

export type Formats = ReturnType<typeof makeFormats>;

/** Seven weekday labels starting at weekStartsOn (2023-01-01 was a Sunday). */
export function weekdayLabels(fmt: Formats, weekStartsOn: number): string[] {
  return Array.from({ length: 7 }, (_, i) =>
    fmt.weekdayShort.format(new Date(2023, 0, 1 + ((weekStartsOn + i) % 7)))
  );
}
