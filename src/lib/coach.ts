import type { Data, Session, Skill } from "./data";
import { addDays, daysBetween, mondayOf, weekday } from "./dates";
import { formatDuration } from "./duration";
import { longDay, monthAndYear, plural, shortDay, weekdayName } from "./format";
import { MILESTONES, thisWeek, total } from "./stats";
import { streakFor } from "./streaks";

// What a coach would say about someone's practice. The app writes a plain version of everything
// itself, so there is always something to read. AI gets the same facts and writes a better one.

export type Coaching = {
  /** This week in a few sentences. */
  week: string;
  /** A habit and something to try. Empty with too little practice. */
  pattern: string;
  /** For a streak that ends without practice today. Empty when there is none. */
  nudge: string;
  /** By skill id: something to think about after a session. */
  questions: Record<string, string>;
  /** By skill id, for skills about to reach a number of hours: what their history shows. Written ahead, to be there when it happens. */
  milestones: Record<string, string>;
};

const DAYS = 28; // four of each weekday
const ENOUGH = 5; // sessions, before a pattern means anything
const SESSIONS = 60; // the newest; keeps a request small, whatever someone logs
const CLOSE = 600; // minutes before a milestone when AI gets to write about it
const RESTING = 3; // days without a skill before it is worth a mention

const ofSkill = (sessions: Session[], skill: Skill) => sessions.filter((s) => s.skill_id === skill.id);
const recent = (sessions: Session[], today: string) => sessions.filter((s) => s.practiced_on > addDays(today, -DAYS) && s.practiced_on <= today);
const daysIn = (sessions: Session[]) => new Set(sessions.map((s) => s.practiced_on)).size;
const latest = (sessions: Session[]) => sessions.reduce((day, s) => (s.practiced_on > day ? s.practiced_on : day), "");

/** "You practiced 4 days this week, mostly Spanish (3h 15m)." */
function practiced(skills: Skill[], week: Session[], when: string) {
  const [top] = skills
    .map((skill) => ({ name: skill.name, minutes: total(ofSkill(week, skill)) }))
    .sort((a, b) => b.minutes - a.minutes);
  const share = top.minutes / total(week);
  const focus = share === 1 ? `all of it ${top.name}` : share > 0.5 ? `mostly ${top.name}` : `with the most time on ${top.name}`;
  return `You practiced ${plural(daysIn(week), "day")} ${when}, ${focus} (${formatDuration(top.minutes)}).`;
}

/** The skill with the longest streak that ends without practice today. */
function atRisk({ skills, sessions }: Data, today: string) {
  return skills
    .map((skill) => ({ skill, ...streakFor(ofSkill(sessions, skill), today) }))
    .filter(({ status, current }) => status === "at-risk" && current > 1)
    .sort((a, b) => b.current - a.current)[0];
}

/** The streak at risk, or else a skill that has been left for a few days. */
function waiting(data: Data, today: string) {
  const risky = atRisk(data, today);
  if (risky) return `Your ${risky.skill.name} streak is at risk: you haven't practiced it since yesterday.`;

  const [left] = data.skills
    .map((skill) => ({ skill, sessions: recent(ofSkill(data.sessions, skill), today) }))
    .filter(({ sessions }) => sessions.length > 1 && daysBetween(latest(sessions), today) >= RESTING)
    .sort((a, b) => total(b.sessions) - total(a.sessions));
  if (!left) return "";
  const last = latest(left.sessions);
  return `You haven't practiced ${left.skill.name} since ${daysBetween(last, today) < 7 ? weekdayName(last) : shortDay(last)}.`;
}

/** Last week's until there is practice in this one. Empty without any practice. */
function weekInWords({ skills, sessions }: Data, today: string): string {
  const past = sessions.filter((s) => s.practiced_on <= today);
  if (past.length === 0) return "";
  const monday = mondayOf(today);
  const week = thisWeek(past, today);
  const lastWeek = past.filter((s) => s.practiced_on >= addDays(monday, -7) && s.practiced_on < monday);
  if (week.length === 0 && lastWeek.length === 0) {
    return `You last practiced on ${shortDay(latest(past))}. A short session today is enough to start again.`;
  }
  const summary = week.length > 0 ? practiced(skills, week, "this week") : practiced(skills, lastWeek, "last week");
  return [summary, waiting({ skills, sessions: past }, today)].filter(Boolean).join(" ");
}

function patternInWords({ sessions }: Data, today: string): string {
  const own = recent(sessions, today);
  if (own.length < ENOUGH) return "";
  // from Sunday, how many of the last four had practice
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const day of new Set(own.map((s) => s.practiced_on))) weekdays[weekday(day)]++;
  const weekend = (weekdays[0] + weekdays[6]) / 2;
  const workdays = weekdays.slice(1, 6).reduce((a, b) => a + b) / 5;
  if (weekend > workdays * 1.5) return "You tend to practice more on weekends. Consider adding a short weekday session to build consistency.";
  if (workdays > weekend * 1.5) return "You tend to practice more during the week. Consider adding a short weekend session to build consistency.";
  return "You practice about as often on weekdays as on weekends. On a busy day, a short session keeps it that way.";
}

function nudgeInWords(data: Data, today: string): string {
  const risky = atRisk(data, today);
  if (!risky) return "";
  const { skill, current, longest } = risky;
  if (current === longest) return `You're 1 session away from your longest ${skill.name} streak ever. 15 minutes today keeps it alive.`;
  return `Your ${skill.name} streak is at ${current} days. 15 minutes today keeps it alive.`;
}

/** The app's own version. */
export const coachingFor = (data: Data, today: string): Coaching => ({
  week: weekInWords(data, today),
  pattern: patternInWords(data, today),
  nudge: nudgeInWords(data, today),
  questions: Object.fromEntries(data.skills.map(({ id, name }) => [id, `What's one thing you learned in this ${name} session?`])),
  milestones: {}, // cheer.ts has one, worked out when it is reached
});

/** How someone got close to a milestone. Rounded, because it will be read a few sessions later. */
function upcoming({ skills, sessions }: Data, today: string) {
  return skills.flatMap((skill) => {
    const own = ofSkill(sessions, skill).filter((s) => s.practiced_on <= today);
    const minutes = total(own);
    const hours = MILESTONES.find((h) => minutes < h * 60 && minutes >= h * 60 - CLOSE);
    if (!hours) return [];
    const weekend = own.filter((s) => [0, 6].includes(weekday(s.practiced_on)));
    return [{
      skill: skill.name,
      hours,
      started: monthAndYear(own.reduce((day, s) => (s.practiced_on < day ? s.practiced_on : day), today)),
      typicalSession: formatDuration(Math.round(minutes / own.length / 5) * 5 || 5),
      longestSession: formatDuration(Math.max(...own.map((s) => s.duration_minutes))),
      longestStreak: plural(streakFor(own, today).longest, "day"),
      timeOnWeekends: `${Math.round((total(weekend) / minutes) * 10) * 10}%`,
    }];
  });
}

/**
 * What AI gets to read, or null without practice in the last four weeks. Holds skills, days and
 * times, but no notes and nothing about who the person is.
 */
export function describePractice(data: Data, today: string): string | null {
  const own = recent(data.sessions, today);
  if (own.length === 0) return null;
  const { week, pattern, nudge } = coachingFor(data, today);
  const close = upcoming(data, today);
  return [
    `Today is ${longDay(today)}.`,
    `Week: ${week}`,
    `Habit: ${pattern || "too early to tell"}`,
    `Streak at risk: ${nudge || "none"}`,
    `Skills: ${JSON.stringify(data.skills.map(({ name }) => name))}`,
    ...(close.length > 0 ? [`Milestones coming up: ${JSON.stringify(close)}`] : []),
    "Sessions from the last four weeks, newest first:",
    ...own.slice(0, SESSIONS).map((s) => `${longDay(s.practiced_on)}, ${data.skills.find((k) => k.id === s.skill_id)?.name}, ${formatDuration(s.duration_minutes)}`),
  ].join("\n");
}
