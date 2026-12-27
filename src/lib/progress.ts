import type { Session, Skill } from "./data";
import { addDays, weekday } from "./dates";
import { formatDuration } from "./duration";
import { total } from "./stats";

export type Bucket = { start: string; minutes: number };

export const mondayOf = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

function sum(sessions: Session[], starts: string[], bucketOf: (day: string) => string): Bucket[] {
  const minutes = new Map(starts.map((start) => [start, 0]));
  for (const session of sessions) {
    const start = bucketOf(session.practiced_on);
    if (minutes.has(start)) minutes.set(start, minutes.get(start)! + session.duration_minutes);
  }
  return starts.map((start) => ({ start, minutes: minutes.get(start)! }));
}

/** Minutes per week (Monday to Sunday), oldest first, ending with this week. */
export function byWeek(sessions: Session[], today: string, count = 12): Bucket[] {
  const last = mondayOf(today);
  return sum(sessions, Array.from({ length: count }, (_, i) => addDays(last, (i - count + 1) * 7)), mondayOf);
}

/** Minutes per calendar month, oldest first, ending with this month. */
export function byMonth(sessions: Session[], today: string, count = 12): Bucket[] {
  const [year, month] = today.split("-").map(Number);
  const starts = Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - count + i, 1)).toISOString().slice(0, 10));
  return sum(sessions, starts, (day) => `${day.slice(0, 7)}-01`);
}

/** Round axis values from 0 up to at least `max` minutes, in two to four steps. */
export function ticks(max: number): number[] {
  const step = [15, 30, 60, 120, 300, 600, 1200, 3000, 6000, 12000].find((s) => max / s <= 4) ?? Math.ceil(max / 240) * 60;
  const steps = Math.max(2, Math.ceil(max / step));
  return Array.from({ length: steps + 1 }, (_, i) => i * step);
}

export type Pace = { status: "reached" | "on-pace" | "behind" | "steady" | "idle"; label: string; text: string };

/** How a goal is going, and what would get it there. Null without a goal. */
export function paceFor(skill: Skill, own: Session[], today: string): Pace | null {
  if (!skill.goal_hours) return null;
  const target = skill.goal_hours * 60;

  if (skill.goal_type === "weekly") {
    const monday = mondayOf(today);
    const done = total(own.filter((s) => s.practiced_on >= monday));
    if (done >= target) return { status: "reached", label: "Goal reached", text: "That's this week's goal done. Anything more is a bonus." };
    const daysGone = (weekday(today) + 6) % 7;
    const daysLeft = 7 - daysGone;
    const need = formatDuration(Math.ceil((target - done) / daysLeft));
    const text = daysLeft === 1 ? `${need} today gets you there.` : `${need} a day gets you there by Sunday.`;
    // today isn't over, so only full days count against the pace
    return done >= (target * daysGone) / 7
      ? { status: "on-pace", label: "On pace", text }
      : { status: "behind", label: "Behind pace", text };
  }

  const left = target - total(own);
  if (left <= 0) return { status: "reached", label: "Goal reached", text: `You've put in all ${skill.goal_hours} hours. Time for a new goal?` };
  const since = addDays(today, -27);
  const recent = total(own.filter((s) => s.practiced_on >= since));
  if (!recent) return { status: "idle", label: "Paused", text: `${formatDuration(left)} to go. Log a session to see when you'll get there.` };
  // a skill started two weeks ago is judged on two weeks, not four
  const first = own.reduce((day, s) => (s.practiced_on < day ? s.practiced_on : day), today);
  const weeks = first > since ? Math.max(1, (Date.parse(today) - Date.parse(first)) / 86400000 / 7) : 4;
  const weekly = recent / weeks;
  const weeksLeft = left / weekly;
  const label = `${formatDuration(Math.round(weekly))} a week`;
  if (weeksLeft > 520) return { status: "steady", label, text: "At this pace it's more than ten years away. A little more each week goes far." };
  const date = new Date(`${addDays(today, Math.ceil(weeksLeft * 7))}T00:00:00Z`);
  const when = date.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
  return { status: "steady", label, text: `At your recent pace, you'll get there around ${when}.` };
}
