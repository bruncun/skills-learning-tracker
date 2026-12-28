import type { Session, Skill } from "./data";
import { addDays, weekday } from "./dates";
import { weekdayName } from "./format";
import { total } from "./stats";

export type Insights = {
  /** with practice, out of DAYS */
  days: number;
  /** empty without earlier weeks to compare with */
  comparison: string;
  /** from Monday */
  weekdays: { name: string; minutes: number; /** with practice */ days: number }[];
  strongest: string | null;
  /** most time first; the last row can stand for several */
  skills: { name: string; color: string; minutes: number }[];
};

export const DAYS = 28; // four of each weekday
const ENOUGH = 5; // sessions, before a pattern means anything
const ROWS = 5; // of skills
const MONDAY = "2024-01-01"; // any Monday, to name the weekdays

const inFourWeeks = (sessions: Session[], today: string) => sessions.filter((s) => s.practiced_on >= addDays(today, 1 - DAYS) && s.practiced_on <= today);

/** How many more sessions it takes before there are insights. */
export const sessionsMissing = (sessions: Session[], today: string) => Math.max(0, ENOUGH - inFourWeeks(sessions, today).length);

/** What the last four weeks say about someone's habits, or null while there is too little to go on. */
export function insightsFor(skills: Skill[], sessions: Session[], today: string): Insights | null {
  const since = addDays(today, 1 - DAYS);
  const before = addDays(since, -DAYS);
  const recent = inFourWeeks(sessions, today);
  if (recent.length < ENOUGH) return null;

  const daysIn = (list: Session[]) => new Set(list.map((s) => s.practiced_on)).size;
  const days = daysIn(recent);
  // only fair against four weeks that were tracked from the start
  const tracked = sessions.some((s) => s.practiced_on <= before);
  const change = days - daysIn(sessions.filter((s) => s.practiced_on >= before && s.practiced_on < since));

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    const own = recent.filter((s) => (weekday(s.practiced_on) + 6) % 7 === i);
    return { name: weekdayName(addDays(MONDAY, i)), minutes: total(own), days: daysIn(own) };
  });
  const best = weekdays.reduce((a, b) => (b.minutes > a.minutes ? b : a));

  const bySkill = skills
    .map(({ name, color, id }) => ({ name, color, minutes: total(recent.filter((s) => s.skill_id === id)) }))
    .filter((skill) => skill.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  const rest = bySkill.length > ROWS ? bySkill.splice(ROWS - 1) : [];
  if (rest.length > 0) bySkill.push({ name: `${rest.length} others`, color: "var(--color-text-tertiary)", minutes: rest.reduce((sum, s) => sum + s.minutes, 0) });

  return {
    days,
    comparison: !tracked ? "" : change === 0 ? "same as the four weeks before" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the four weeks before`,
    weekdays,
    strongest: best.days > 1 ? best.name : null, // one good Thursday isn't a habit
    skills: bySkill,
  };
}
