import { addDays } from "./dates";

export type Streak = {
  current: number;
  longest: number;
  /** "at-risk": practiced yesterday but not yet today. */
  status: "active" | "at-risk" | "broken";
};

export function streakFor(sessions: { practiced_on: string }[], today: string): Streak {
  const practiced = new Set(sessions.map((s) => s.practiced_on));

  let longest = 0;
  for (const day of practiced) {
    if (practiced.has(addDays(day, -1))) continue; // not the start of a run
    let length = 1;
    while (practiced.has(addDays(day, length))) length++;
    longest = Math.max(longest, length);
  }

  const status = practiced.has(today)
    ? "active"
    : practiced.has(addDays(today, -1))
      ? "at-risk"
      : "broken";

  let current = 0;
  if (status !== "broken") {
    let cursor = status === "active" ? today : addDays(today, -1);
    while (practiced.has(cursor)) {
      current++;
      cursor = addDays(cursor, -1);
    }
  }

  return { current, longest, status };
}
