const ISO_LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function dateFromIsoLocalDate(value: string): Date | null {
  if (!ISO_LOCAL_DATE_PATTERN.test(value)) return null;

  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function toIsoLocalDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Returns the local calendar date for an injected clock in an IANA timezone. */
export function isoLocalDateAtTimezone(now: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: timezone,
    year: "numeric",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

/** Returns true only for real dates expressed as YYYY-MM-DD. */
export function isValidIsoLocalDate(value: string): boolean {
  return dateFromIsoLocalDate(value) !== null;
}

/** Offsets a valid local date by whole calendar days. */
export function addIsoLocalDays(value: string, days: number): string {
  const date = dateFromIsoLocalDate(value);
  if (!date) throw new TypeError(`Invalid ISO local date: ${value}`);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoLocalDate(date);
}

/** Offsets a valid local date by whole calendar months, clamping month-end days. */
export function addIsoLocalMonths(value: string, months: number): string {
  const date = dateFromIsoLocalDate(value);
  if (!date) throw new TypeError(`Invalid ISO local date: ${value}`);

  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return toIsoLocalDate(date);
}
