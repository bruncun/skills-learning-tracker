import { addDays } from "./dates";

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Building a formatter is slow and the heatmap formats hundreds of days, so each is made once.
const formatter = (options: Intl.DateTimeFormatOptions) => {
  const { format } = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });
  return (day: string) => format(new Date(`${day}T00:00:00Z`));
};

export const shortDay = formatter({ month: "short", day: "numeric" });
export const shortDayAndYear = formatter({ month: "short", day: "numeric", year: "numeric" });

export function friendlyDay(day: string, today: string) {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return sameYear ? shortDay(day) : shortDayAndYear(day);
}

const letters = new Intl.Segmenter();
/** For the round pictures. Whole, also when it is an emoji. */
export const firstLetter = (name: string) => letters.segment(name.trim())[Symbol.iterator]().next().value?.segment ?? "";
export const firstName = (name: string) => name.trim().split(/\s+/)[0];

export const longDay = formatter({ weekday: "short", month: "short", day: "numeric", year: "numeric" });
export const monthAndYear = formatter({ month: "long", year: "numeric" });
export const monthLong = formatter({ month: "long" });
export const monthName = formatter({ month: "short" });
export const weekdayLetter = formatter({ weekday: "narrow" });
export const weekdayName = formatter({ weekday: "long" });
