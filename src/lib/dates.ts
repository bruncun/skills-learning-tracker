// Practice dates are local calendar days ("YYYY-MM-DD"), never timestamps.
export function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Calendar arithmetic in UTC, so daylight saving changes can't skip a day. */
export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function weekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** The Monday that starts the day's week. */
export const mondayOf = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

/** Stands in for today while a page is prerendered, when the visitor's date isn't known. */
export const UNKNOWN_DAY = "2000-01-02";
