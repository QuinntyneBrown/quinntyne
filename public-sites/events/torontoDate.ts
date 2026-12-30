export const TORONTO_TIMEZONE = "America/Toronto";

export type DateFilterBucket =
  | "all"
  | "today"
  | "this-week"
  | "this-weekend"
  | "this-month"
  | "upcoming";

export interface SchedulableEvent {
  startDate: string; // YYYY-MM-DD in America/Toronto
  endDate: string; // YYYY-MM-DD in America/Toronto
  occurrenceDates?: string[]; // Optional discrete YYYY-MM-DD dates in America/Toronto
}

export function getTorontoDateParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TORONTO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? "2026");
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "12");
  const day = Number(parts.find((p) => p.type === "day")?.value ?? "29");
  return { year, month, day };
}

export function getTorontoTodayIso(now: Date = new Date()): string {
  const { year, month, day } = getTorontoDateParts(now);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatTorontoTodayLabel(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TORONTO_TIMEZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now);
}

export function formatIsoDateToronto(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d, 17, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TORONTO_TIMEZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(anchor);
}

function isoToUtcNoon(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function utcNoonToIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = isoToUtcNoon(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return utcNoonToIso(d);
}

export function dayOfWeekIso(isoDate: string): number {
  return isoToUtcNoon(isoDate).getUTCDay();
}

export function lastDayOfMonthIso(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0, 12, 0, 0));
  return utcNoonToIso(last);
}

export function getTorontoWeekendWindow(todayIso: string): [string, string] {
  const dow = dayOfWeekIso(todayIso);
  if (dow === 0) return [todayIso, todayIso]; // Sunday
  if (dow === 6) return [todayIso, addDaysIso(todayIso, 1)]; // Sat-Sun
  if (dow === 5) return [todayIso, addDaysIso(todayIso, 2)]; // Fri-Sun
  const saturday = addDaysIso(todayIso, 6 - dow);
  const sunday = addDaysIso(todayIso, 7 - dow);
  return [saturday, sunday];
}

function eventOverlapsWindow(
  event: SchedulableEvent,
  windowStart: string,
  windowEnd: string,
): boolean {
  if (event.occurrenceDates && event.occurrenceDates.length > 0) {
    return event.occurrenceDates.some(
      (date) => date >= windowStart && date <= windowEnd,
    );
  }
  return event.startDate <= windowEnd && event.endDate >= windowStart;
}

export function matchesTorontoDateBucket(
  event: SchedulableEvent,
  bucket: DateFilterBucket,
  todayIso: string,
): boolean {
  switch (bucket) {
    case "all":
      return true;
    case "today":
      return eventOverlapsWindow(event, todayIso, todayIso);
    case "this-week":
      return eventOverlapsWindow(event, todayIso, addDaysIso(todayIso, 6));
    case "this-weekend": {
      const [start, end] = getTorontoWeekendWindow(todayIso);
      return eventOverlapsWindow(event, start, end);
    }
    case "this-month":
      return eventOverlapsWindow(event, todayIso, lastDayOfMonthIso(todayIso));
    case "upcoming":
      if (event.occurrenceDates && event.occurrenceDates.length > 0) {
        return event.occurrenceDates.some((date) => date >= todayIso);
      }
      return event.endDate >= todayIso;
    default:
      return true;
  }
}

export function getNextOccurrenceLabel(
  event: SchedulableEvent,
  todayIso: string,
): string | null {
  if (event.occurrenceDates && event.occurrenceDates.length > 0) {
    const next = event.occurrenceDates.find((d) => d >= todayIso);
    return next ? formatIsoDateToronto(next) : null;
  }
  if (event.startDate <= todayIso && event.endDate >= todayIso) {
    return "Open today · " + formatIsoDateToronto(todayIso);
  }
  if (event.startDate > todayIso) {
    return "Starts " + formatIsoDateToronto(event.startDate);
  }
  return null;
}
