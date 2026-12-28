import type { Session, Skill } from "./data";
import { addDays, daysBetween, mondayOf, weekday } from "./dates";
import { formatDuration } from "./duration";
import { monthAndYear, monthLong, plural } from "./format";
import { between, daysOf, firstDay, thisWeek, total } from "./stats";

export type Bucket = { start: string; minutes: number };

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
    const done = total(thisWeek(own, today));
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
  const first = firstDay(own);
  const weeks = first > since ? Math.max(1, daysBetween(first, today) / 7) : 4;
  const weekly = recent / weeks;
  const weeksLeft = left / weekly;
  const label = `${formatDuration(Math.round(weekly))} a week`;
  if (weeksLeft > 520) return { status: "steady", label, text: "At this pace it's more than ten years away. A little more each week goes far." };
  const when = monthAndYear(addDays(today, Math.ceil(weeksLeft * 7)));
  return { status: "steady", label, text: `At your recent pace, you'll get there around ${when}.` };
}

/** A weekly goal in hours that someone already about reaches, to the half hour. Null until there are two weeks to go by. */
export function goalToSuggest(own: Session[], today: string): number | null {
  const weeks = byWeek(own, today, 4).filter((week) => week.minutes > 0);
  if (weeks.length < 2) return null;
  return Math.max(0.5, Math.round(weeks.reduce((sum, week) => sum + week.minutes, 0) / 4 / 30) / 2);
}

/** The heatmap in words. */
export function yearSummary(sessions: Session[], from: string, today: string): string {
  const year = between(sessions, from, today);
  if (!year.length) return "No practice in the past year.";
  const busiest = byMonth(year, today, 13).reduce((best, month) => (month.minutes >= best.minutes ? month : best));
  return `You practiced on ${plural(daysOf(year).size, "day")}, ${formatDuration(total(year))} in all. Your busiest month was ${monthLong(busiest.start)}.`;
}

/** A month of the phone calendar in words. The month is "YYYY-MM". */
export function monthSummary(sessions: Session[], month: string): string {
  const own = sessions.filter((s) => s.practiced_on.startsWith(month));
  return own.length ? `practiced on ${plural(daysOf(own).size, "day")}, ${formatDuration(total(own))} in all` : "no practice";
}
