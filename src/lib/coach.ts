import type { Data, Session, Skill } from "./data";
import { addDays, daysBetween, weekday } from "./dates";
import { formatDuration } from "./duration";
import { longDay, monthAndYear, plural, shortDay, weekdayName } from "./format";
import { bySkill, daysOf, firstDay, lastDay, lastWeek, MILESTONES, ofSkill, thisWeek, total } from "./stats";
import { streakFor } from "./streaks";

// What a coach would say about someone's practice. The app writes a plain version of everything
// itself, so there is always something to read. AI gets the data and writes a better one.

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

const recent = (sessions: Session[], today: string) => sessions.filter((s) => s.practiced_on > addDays(today, -DAYS) && s.practiced_on <= today);

/** "4 days of practice this week, most of it Spanish (3h 15m)." */
function practiced(skills: Skill[], week: Session[], when: string) {
  const [top, second] = bySkill(skills, week).sort((a, b) => b.minutes - a.minutes);
  const days = `${plural(daysOf(week).size, "day")} of practice ${when}`;
  if (!top) return `${days}.`; // the skill was added somewhere else since the skills were read
  if (second?.minutes === top.minutes) return `${days}, ${formatDuration(total(week))} in all.`;
  const { name } = top.skill;
  const share = top.minutes / total(week);
  const focus = share === 1 ? `all of it ${name}` : share > 0.5 ? `most of it ${name}` : `${name} most of all`;
  return `${days}, ${focus} (${formatDuration(top.minutes)}).`;
}

/** The skill with the longest streak that ends without practice today. */
function atRisk({ skills, sessions }: Data, today: string) {
  return skills
    .map((skill) => ({ skill, ...streakFor(ofSkill(sessions, skill.id), today) }))
    .filter(({ status, current }) => status === "at-risk" && current > 1)
    .sort((a, b) => b.current - a.current)[0];
}

/** A skill that has been left for a few days. A streak at risk is for the nudge. */
function waiting(data: Data, today: string) {
  const [left] = data.skills
    .map((skill) => ({ skill, sessions: recent(ofSkill(data.sessions, skill.id), today) }))
    .filter(({ sessions }) => sessions.length > 1 && daysBetween(lastDay(sessions), today) >= RESTING)
    .sort((a, b) => total(b.sessions) - total(a.sessions));
  if (!left) return "";
  const last = lastDay(left.sessions);
  return `${left.skill.name} has been waiting since ${daysBetween(last, today) < 7 ? weekdayName(last) : shortDay(last)}.`;
}

/** Last week's until there is practice in this one. Empty without any practice. */
function weekInWords({ skills, sessions }: Data, today: string): string {
  const past = sessions.filter((s) => s.practiced_on <= today);
  if (past.length === 0) return "";
  const week = thisWeek(past, today);
  const before = lastWeek(past, today);
  if (week.length === 0 && before.length === 0) {
    return `You last practiced on ${shortDay(lastDay(past))}. A short session today is enough to start again.`;
  }
  const summary = week.length > 0 ? practiced(skills, week, "this week") : practiced(skills, before, "last week");
  return [summary, waiting({ skills, sessions: past }, today)].filter(Boolean).join(" ");
}

function patternInWords({ sessions }: Data, today: string): string {
  const own = recent(sessions, today);
  if (own.length < ENOUGH) return "";
  // from Sunday, how many of the last four had practice
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  for (const day of daysOf(own)) weekdays[weekday(day)]++;
  const weekend = (weekdays[0] + weekdays[6]) / 2;
  const workdays = weekdays.slice(1, 6).reduce((a, b) => a + b) / 5;
  if (weekend > workdays * 1.5) return "Weekends are when you practice most. A quick session midweek would make the gap shorter.";
  if (workdays > weekend * 1.5) return "Weekdays are when you practice most. A quick session on Saturday or Sunday would make the gap shorter.";
  return "You practice as often on weekdays as on weekends. Try giving your next session one clear goal.";
}

function nudgeInWords(data: Data, today: string): string {
  const risky = atRisk(data, today);
  if (!risky) return "";
  const { skill, current, longest } = risky;
  if (current === longest) return `Practice ${skill.name} today and ${current + 1} days in a row will be your new record.`;
  return `Practice ${skill.name} today to make it ${current + 1} days in a row.`;
}

/** The app's own version. */
export const coachingFor = (data: Data, today: string): Coaching => ({
  week: weekInWords(data, today),
  pattern: patternInWords(data, today),
  nudge: nudgeInWords(data, today),
  questions: Object.fromEntries(data.skills.map(({ id, name }) => [id, `What do you want to remember from this ${name} session?`])),
  milestones: {}, // cheer.ts has one, worked out when it is reached
});

/** What AI gets about a stretch of time. */
function describe(skills: Skill[], sessions: Session[]) {
  const sum = (own: Session[]) => ({ days: daysOf(own).size, time: formatDuration(total(own)) });
  return { ...sum(sessions), bySkill: Object.fromEntries(bySkill(skills, sessions).map(({ skill }) => [skill.name, sum(ofSkill(sessions, skill.id))])) };
}

/** What AI gets about a skill. */
function describeSkill(skill: Skill, sessions: Session[], today: string) {
  const own = ofSkill(sessions, skill.id);
  if (own.length === 0) return { name: skill.name };
  const minutes = total(own);
  const { current, longest, status } = streakFor(own, today);
  const weekend = own.filter((s) => [0, 6].includes(weekday(s.practiced_on)));
  return {
    name: skill.name,
    total: formatDuration(minutes),
    goal: skill.goal_type ? `${skill.goal_hours}h ${skill.goal_type === "weekly" ? "a week" : "in total"}` : undefined,
    started: monthAndYear(firstDay(own)),
    lastPracticed: longDay(lastDay(own)),
    streakDays: current,
    longestStreakDays: longest,
    streakEndsToday: status === "at-risk" && current > 1,
    typicalSession: formatDuration(Math.round(minutes / own.length / 5) * 5 || 5),
    longestSession: formatDuration(Math.max(...own.map((s) => s.duration_minutes))),
    timeOnWeekends: `${Math.round((total(weekend) / minutes) * 10) * 10}%`,
    milestoneSoon: MILESTONES.find((hours) => minutes < hours * 60 && minutes >= hours * 60 - CLOSE),
  };
}

/**
 * What AI gets to read, or null without practice in the last four weeks. Holds skills, goals, days
 * and times, but no notes and nothing about who the person is.
 */
export function describePractice({ skills, sessions }: Data, today: string): string | null {
  const past = sessions.filter((s) => s.practiced_on <= today);
  const own = recent(past, today);
  if (own.length === 0) return null;
  const summary = {
    today: longDay(today),
    thisWeekSinceMonday: describe(skills, thisWeek(past, today)),
    lastWeek: describe(skills, lastWeek(past, today)),
    lastFourWeeks: describe(skills, own),
    streakToSave: atRisk({ skills, sessions: past }, today)?.skill.name, // the one "Practice next" shows
    skills: skills.map((skill) => describeSkill(skill, past, today)),
  };
  return [
    JSON.stringify(summary),
    "Sessions from the last four weeks, newest first:",
    ...own.slice(0, SESSIONS).map((s) => `${longDay(s.practiced_on)}, ${skills.find((k) => k.id === s.skill_id)?.name}, ${formatDuration(s.duration_minutes)}`),
  ].join("\n");
}
