import { addDays } from "./dates";

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...options });

export function friendlyDay(day: string, today: string) {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return format(day, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

export const shortDay = (day: string) => format(day, { month: "short", day: "numeric" });
export const longDay = (day: string) => format(day, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
export const monthName = (day: string) => format(day, { month: "short" });
export const weekdayLetter = (day: string) => format(day, { weekday: "narrow" });
