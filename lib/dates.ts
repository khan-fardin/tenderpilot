const DAY = 86_400_000;

/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dayIn(tz: string, at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}
export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY);
}
/** Convert a wall-clock time in a zone to a UTC ISO string. */
export function zonedToUtc(day: string, time: string, tz: string): string {
  const guess = Date.parse(`${day}T${time}:00Z`);
  const offset = (at: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
        .formatToParts(new Date(at)).map((x) => [x.type, x.value]),
    );
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - at;
  };
  // Second pass handles offsets that change near the guessed instant (daylight saving).
  return new Date(guess - offset(guess - offset(guess))).toISOString();
}
/** Days left, counted as calendar days in the buyer's time zone. */
export function daysLeft(deadlineUtc: string, tz: string, now: Date): number {
  return diffDays(dayIn(tz, now), dayIn(tz, new Date(deadlineUtc)));
}
export function isLate(deadlineUtc: string, now: Date): boolean {
  return now.getTime() > Date.parse(deadlineUtc);
}
export function isExpired(day: string | null, now: Date): boolean {
  return day !== null && day < now.toISOString().slice(0, 10);
}
export function shiftIso(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY).toISOString();
}
export function fmtDateTime(iso: string, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(new Date(iso));
}
export function fmtDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(day + "T00:00:00Z"));
}
