import type { Data, Session, Skill } from "./data";
import { addDays, mondayOf } from "./dates";
import { formatDuration } from "./duration";
import { longDay, monthAndYear, plural, shortDay, weekdayLetter } from "./format";
import { level, total } from "./stats";
import { streakFor } from "./streaks";

// What a sharing card says. Drawing it is in card-canvas.ts. Notes never go on a card.

export type Visual =
  /** One bar per day, stacked by skill. */
  | { type: "bars"; bars: { label: string; parts: { color: string; minutes: number }[] }[] }
  /** One cell per day of the month, starting on a Monday. */
  | { type: "month"; offset: number; days: { level: number; future: boolean }[] }
  /** The days up to `end`, with the streak lit. */
  | { type: "streak"; end: string; length: number; practiced: Set<string> }
  /** Total minutes after each day of practice, up to the milestone. */
  | { type: "climb"; points: { day: string; minutes: number }[] };

export type Card = {
  kind: "week" | "month" | "streak" | "milestone";
  id: string;
  /** In the list to choose from. */
  name: string;
  title: string;
  dates: string;
  big: string;
  caption: string;
  /** The skill's color, for a card about one skill. */
  color?: string;
  visual: Visual;
  details: { label: string; value: string; color?: string }[];
};

const MILESTONES = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000]; // hours
const STREAKS = [30, 100, 365]; // days
const MONTHS = 6;

const daysOf = (sessions: Session[]) => new Set(sessions.map((s) => s.practiced_on));

/** Most practiced first. Four or more become the top two and the rest, so the times add up. */
function bySkill(skills: Skill[], sessions: Session[]): Card["details"] {
  const rows = skills
    .map(({ id, name, color }) => ({ name, color, minutes: total(sessions.filter((s) => s.skill_id === id)) }))
    .filter((row) => row.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  const shown = rows.length > 3 ? 2 : 3;
  const rest = rows.slice(shown);
  return [
    ...rows.slice(0, shown).map(({ name, color, minutes }) => ({ label: name, value: formatDuration(minutes), color })),
    ...(rest.length ? [{ label: `${rest.length} more skills`, value: formatDuration(rest.reduce((sum, row) => sum + row.minutes, 0)) }] : []),
  ];
}

function weekCard({ skills, sessions }: Data, monday: string, name: string): Card | null {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const own = sessions.filter((s) => s.practiced_on >= days[0] && s.practiced_on <= days[6]);
  if (!own.length) return null;
  return {
    kind: "week",
    id: `week-${monday}`,
    name,
    title: "My week",
    dates: `${shortDay(days[0])} – ${shortDay(days[6])}`,
    big: formatDuration(total(own)),
    caption: `practiced on ${plural(daysOf(own).size, "day")}`,
    visual: {
      type: "bars",
      bars: days.map((day) => ({
        label: weekdayLetter(day),
        parts: skills
          .map((skill) => ({ color: skill.color, minutes: total(own.filter((s) => s.practiced_on === day && s.skill_id === skill.id)) }))
          .filter((part) => part.minutes > 0),
      })),
    },
    details: bySkill(skills, own),
  };
}

function monthCard({ skills, sessions }: Data, month: string, today: string): Card {
  const own = sessions.filter((s) => s.practiced_on.startsWith(month));
  const first = `${month}-01`;
  const days: string[] = [];
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  return {
    kind: "month",
    id: `month-${month}`,
    name: monthAndYear(first),
    title: "My month",
    dates: monthAndYear(first),
    big: formatDuration(total(own)),
    caption: `practiced on ${plural(daysOf(own).size, "day")}`,
    visual: {
      type: "month",
      offset: (Date.parse(first) - Date.parse(mondayOf(first))) / 86_400_000,
      days: days.map((day) => ({ level: level(total(own.filter((s) => s.practiced_on === day))), future: day > today })),
    },
    details: bySkill(skills, own),
  };
}

/** The last day of the longest run of days. */
function longestEnds(practiced: Set<string>, length: number) {
  for (const day of practiced) {
    let run = 1;
    while (run < length && practiced.has(addDays(day, -run))) run++;
    if (run === length) return day;
  }
  return null;
}

function streakCard({ skills, sessions }: Data, name: string, end: string, length: number, today: string): Card {
  const start = addDays(end, 1 - length);
  const own = sessions.filter((s) => s.practiced_on >= start && s.practiced_on <= end);
  const running = end >= addDays(today, -1);
  const reached = STREAKS.findLast((days) => length >= days);
  return {
    kind: "streak",
    id: running ? "streak-current" : "streak-best",
    name: `${name}: ${plural(length, "day")}`,
    title: reached ? `${reached}-day streak reached` : running ? "My streak" : "My best streak",
    dates: running ? `Since ${shortDay(start)}` : `${shortDay(start)} – ${shortDay(end)}`,
    big: String(length),
    caption: "days in a row",
    visual: { type: "streak", end: running ? today : end, length, practiced: daysOf(sessions) },
    details: [
      { label: "Practiced", value: formatDuration(total(own)) },
      { label: "Sessions", value: String(own.length) },
      { label: "Skills", value: String(skills.filter((skill) => own.some((s) => s.skill_id === skill.id)).length) },
    ],
  };
}

/** The highest milestone reached, for one skill or for everything. */
function milestoneCard(sessions: Session[], skill?: Skill): Card | null {
  const own = sessions
    .filter((s) => !skill || s.skill_id === skill.id)
    .sort((a, b) => a.practiced_on.localeCompare(b.practiced_on));
  const hours = MILESTONES.findLast((target) => total(own) >= target * 60);
  if (!hours) return null;

  const byDay = new Map<string, number>();
  let minutes = 0;
  let count = 0;
  for (const session of own) {
    minutes += session.duration_minutes;
    count++;
    byDay.set(session.practiced_on, minutes);
    if (minutes >= hours * 60) break;
  }
  const points = [...byDay].map(([day, sum]) => ({ day, minutes: sum }));
  const reached = points[points.length - 1].day;
  return {
    kind: "milestone",
    id: `milestone-${skill?.id ?? "all"}`,
    name: `${hours} hours ${skill ? `of ${skill.name}` : "in total"}`,
    title: "Milestone reached",
    dates: longDay(reached).replace(/^\w+, /, ""),
    big: `${hours}h`,
    caption: skill ? `of ${skill.name}` : "of practice",
    color: skill?.color,
    visual: { type: "climb", points },
    details: [
      { label: "Sessions", value: String(count) },
      { label: "Days practiced", value: String(points.length) },
      { label: "Average session", value: formatDuration(Math.round(minutes / count)) },
    ],
  };
}

/** Every card there is something to show for. Someone with any practice always has a month. */
export function cardsFor(data: Data, today: string): Card[] {
  const { skills, sessions } = data;
  const monday = mondayOf(today);
  const months = [...new Set(sessions.map((s) => s.practiced_on.slice(0, 7)))].sort().reverse().slice(0, MONTHS);
  const streak = streakFor(sessions, today);
  const bestEnds = streak.longest > Math.max(1, streak.current) ? longestEnds(daysOf(sessions), streak.longest) : null;

  return [
    weekCard(data, monday, "This week"),
    weekCard(data, addDays(monday, -7), "Last week"),
    ...months.map((month) => monthCard(data, month, today)),
    streak.current > 1 ? streakCard(data, "Current streak", streak.status === "active" ? today : addDays(today, -1), streak.current, today) : null,
    bestEnds ? streakCard(data, "Best streak", bestEnds, streak.longest, today) : null,
    ...skills.map((skill) => milestoneCard(sessions, skill)),
    skills.length > 1 ? milestoneCard(sessions) : null,
  ].filter((card) => card !== null);
}

/** The card in words, for people who can't see the picture. */
export const describeCard = ({ title, dates, big, caption, details }: Card) =>
  `${title}, ${dates}: ${big} ${caption}. ${details.map(({ label, value }) => `${label}: ${value}`).join(", ")}.`;
