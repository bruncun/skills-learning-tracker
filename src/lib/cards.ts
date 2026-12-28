import type { Data, Session, Skill } from "./data";
import { addDays, daysBetween, daysFrom, mondayOf } from "./dates";
import { formatDuration } from "./duration";
import { monthAndYear, monthName, plural, shortDay, shortDayAndYear, weekdayLetter } from "./format";
import { between, bySkill, daysOf, lastDay, level, milestoneBetween, ofSkill, onDay, total } from "./stats";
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
  title: string;
  dates: string;
  big: string;
  caption: string;
  /** The skill's color, for a card about one skill. */
  color?: string;
  visual: Visual;
  details: { label: string; value: string; color?: string }[];
};

const STREAKS = [30, 100]; // days

/** Most practiced first. Four or more become the top two and the rest, so the times add up. */
function skillDetails(skills: Skill[], sessions: Session[]): Card["details"] {
  const rows = bySkill(skills, sessions).sort((a, b) => b.minutes - a.minutes);
  const shown = rows.length > 3 ? 2 : 3;
  const rest = rows.slice(shown);
  return [
    ...rows.slice(0, shown).map(({ skill, minutes }) => ({ label: skill.name, value: formatDuration(minutes), color: skill.color })),
    ...(rest.length ? [{ label: `${rest.length} more skills`, value: formatDuration(rest.reduce((sum, row) => sum + row.minutes, 0)) }] : []),
  ];
}

function weekCard({ skills, sessions }: Data, monday: string): Card {
  const days = daysFrom(monday, 7);
  const own = between(sessions, days[0], days[6]);
  return {
    kind: "week",
    id: "week",
    title: "My week",
    dates: `${shortDay(days[0])} – ${shortDay(days[6])}`,
    big: formatDuration(total(own)),
    caption: `practiced on ${plural(daysOf(own).size, "day")}`,
    visual: {
      type: "bars",
      bars: days.map((day) => ({
        label: weekdayLetter(day),
        parts: bySkill(skills, onDay(own, day)).map(({ skill, minutes }) => ({ color: skill.color, minutes })),
      })),
    },
    details: skillDetails(skills, own),
  };
}

function monthCard({ skills, sessions }: Data, month: string, today: string): Card {
  const own = sessions.filter((s) => s.practiced_on.startsWith(month));
  const first = `${month}-01`;
  const days = daysFrom(first, 31).filter((day) => day.startsWith(month));
  return {
    kind: "month",
    id: "month",
    title: "My month",
    dates: monthAndYear(first),
    big: formatDuration(total(own)),
    caption: `practiced on ${plural(daysOf(own).size, "day")}`,
    visual: {
      type: "month",
      offset: daysBetween(mondayOf(first), first),
      days: days.map((day) => ({ level: level(total(onDay(own, day))), future: day > today })),
    },
    details: skillDetails(skills, own),
  };
}

/** The last day of the longest run of days. */
function longestEnds(practiced: Set<string>, length: number) {
  for (const day of practiced) {
    let run = 1;
    while (run < length && practiced.has(addDays(day, -run))) run++;
    if (run === length) return day;
  }
  throw new Error("No run of that length");
}

/** The longest streak, once it is an achievement. It stays one after the streak ends. */
function streakCard({ skills, sessions }: Data, today: string): Card | null {
  const { longest: length } = streakFor(sessions, today);
  const reached = STREAKS.findLast((days) => length >= days);
  if (!reached) return null;
  const end = longestEnds(daysOf(sessions), length);
  const start = addDays(end, 1 - length);
  const own = between(sessions, start, end);
  const running = end >= addDays(today, -1);
  const years = length >= 365; // the days alone would say too little
  const month = (day: string) => `${monthName(day)} ${day.slice(0, 4)}`;
  return {
    kind: "streak",
    id: "streak",
    title: `${reached}-day streak reached`,
    dates: running ? `Since ${years ? shortDayAndYear(start) : shortDay(start)}` : years ? `${month(start)} – ${month(end)}` : `${shortDay(start)} – ${shortDay(end)}`,
    big: String(length),
    caption: "days in a row",
    visual: { type: "streak", end: running ? today : end, length, practiced: daysOf(sessions) },
    details: [
      { label: "Practiced", value: formatDuration(total(own)) },
      { label: "Sessions", value: String(own.length) },
      { label: "Skills", value: String(bySkill(skills, own).length) },
    ],
  };
}

/** The highest milestone a skill has reached. */
function milestoneCard(sessions: Session[], skill: Skill): Card | null {
  const own = ofSkill(sessions, skill.id).sort((a, b) => a.practiced_on.localeCompare(b.practiced_on));
  const hours = milestoneBetween(0, total(own));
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
    id: `milestone-${skill.id}`,
    title: "Milestone reached",
    dates: shortDayAndYear(reached),
    big: `${hours}h`,
    caption: `of ${skill.name}`,
    color: skill.color,
    visual: { type: "climb", points },
    details: [
      { label: "Sessions", value: String(count) },
      { label: "Days practiced", value: String(points.length) },
      { label: "Average session", value: formatDuration(Math.round(minutes / count)) },
    ],
  };
}

/** The latest week and month with practice, and each achievement reached. */
export function cardsFor(data: Data, today: string): Card[] {
  const { skills, sessions } = data;
  if (!sessions.length) return [];
  const latest = lastDay(sessions);
  return [
    weekCard(data, mondayOf(latest)),
    monthCard(data, latest.slice(0, 7), today),
    streakCard(data, today),
    ...skills.map((skill) => milestoneCard(sessions, skill)),
  ].filter((card) => card !== null);
}

/** The card in words, for people who can't see the picture. */
export const describeCard = ({ title, dates, big, caption, details }: Card) =>
  `${title}, ${dates}: ${big} ${caption}. ${details.map(({ label, value }) => `${label}: ${value}`).join(", ")}.`;
