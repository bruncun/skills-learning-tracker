import type { Session, Skill } from "./data";
import { addDays, weekday } from "./dates";
import { plural, weekdayName } from "./format";
import { total } from "./stats";

export type Insight = { label: string; value: string; detail: string };

export const DAYS = 28; // four of each weekday
const ENOUGH = 5; // sessions, before a pattern means anything

const inFourWeeks = (sessions: Session[], today: string) => sessions.filter((s) => s.practiced_on >= addDays(today, 1 - DAYS) && s.practiced_on <= today);

/** How many more sessions it takes before there are insights. */
export const sessionsMissing = (sessions: Session[], today: string) => Math.max(0, ENOUGH - inFourWeeks(sessions, today).length);

/**
 * What the last four weeks say about someone's habits: always the same three facts, or
 * null while there is too little to go on.
 */
export function insightsFor(skills: Skill[], sessions: Session[], today: string): Insight[] | null {
  const since = addDays(today, 1 - DAYS);
  const before = addDays(since, -DAYS);
  const recent = inFourWeeks(sessions, today);
  if (recent.length < ENOUGH) return null;

  const daysIn = (list: Session[]) => new Set(list.map((s) => s.practiced_on)).size;
  const days = daysIn(recent);
  // only fair against four weeks that were tracked from the start
  const tracked = sessions.some((s) => s.practiced_on <= before);
  const change = days - daysIn(sessions.filter((s) => s.practiced_on >= before && s.practiced_on < since));

  const byWeekday = most(recent, (s) => String(weekday(s.practiced_on)));
  const bySkill = most(recent, (s) => s.skill_id);
  const share = Math.round((bySkill.minutes / total(recent)) * 100);

  return [
    {
      label: "Days practiced",
      value: `${days} of ${DAYS}`,
      detail: !tracked ? "In the last four weeks" : change === 0 ? "Same as the four weeks before" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the four weeks before`,
    },
    {
      label: "Strongest day",
      value: weekdayName(byWeekday.newest),
      detail: `${plural(byWeekday.count, "session")} in four weeks`,
    },
    {
      label: "Most time on",
      value: skills.find((s) => s.id === bySkill.key)?.name ?? "",
      detail: `${share}% of your practice`,
    },
  ];
}

/** The group with the most minutes. The first to appear wins a tie. */
function most(sessions: Session[], keyOf: (session: Session) => string) {
  const groups = new Map<string, Session[]>();
  for (const session of sessions) groups.set(keyOf(session), [...(groups.get(keyOf(session)) ?? []), session]);
  const [key, list] = [...groups].reduce((best, group) => (total(group[1]) > total(best[1]) ? group : best));
  return { key, minutes: total(list), count: list.length, newest: list[0].practiced_on };
}
