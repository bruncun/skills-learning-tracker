import type { Data, Session, Skill } from "./data";
import { addDays, daysBetween, mondayOf, weekday } from "./dates";
import { formatDuration } from "./duration";
import { longDay, monthAndYear, shortDay, weekdayName } from "./format";
import { byWeek } from "./progress";
import { between, bySkill, daysOf, firstDay, lastDay, lastWeek, MILESTONES, ofSkill, thisWeek, total } from "./stats";
import { streakFor } from "./streaks";

// What a coach would say about someone's practice. The app writes a plain version of everything
// itself, so there is always something to read. AI gets the data and writes a better one.

export type Coaching = {
  /** What the numbers and the chart of the week don't say, and something to try. */
  week: string;
  /** For a streak that ends without practice today. Empty when there is none. */
  nudge: string;
  /** By skill id: a habit and something to try. Skills with too little practice have none. */
  patterns: Record<string, string>;
  /** By skill id: something to write a note about. */
  questions: Record<string, string>;
  /** By skill id, for skills about to reach a number of hours: what their history shows. Written ahead, to be there when it happens. */
  milestones: Record<string, string>;
};

const DAYS = 28; // four of each weekday
const TREND = 84; // the twelve weeks in the chart that a pattern is about
const ENOUGH = 5; // sessions in it, before a pattern means anything
const SESSIONS = 60; // the newest; keeps a request small, whatever someone logs
const CLOSE = 600; // minutes before a milestone when AI gets to write about it

const recent = (sessions: Session[], today: string) => sessions.filter((s) => s.practiced_on > addDays(today, -DAYS) && s.practiced_on <= today);

/** The skill with the longest streak that ends without practice today. */
function atRisk({ skills, sessions }: Data, today: string) {
  return skills
    .map((skill) => ({ skill, ...streakFor(ofSkill(sessions, skill.id), today) }))
    .filter(({ status, current }) => status === "at-risk" && current > 1)
    .sort((a, b) => b.current - a.current)[0];
}

/** How this week compares with the last one by the same day. */
function comparedToLast(skills: Skill[], sessions: Session[], today: string) {
  const week = thisWeek(sessions, today);
  const monday = mondayOf(today);
  if (lastWeek(sessions, today).length === 0) {
    return firstDay(sessions) >= monday ? "This is your first week. A short session every other day is a good start." : "You're back after a week off. Short sessions are enough to find your rhythm.";
  }
  const before = between(sessions, addDays(monday, -7), addDays(today, -7));
  const change = total(week) - total(before);
  if (Math.abs(change) < 15) return "You're right where you were at this point last week.";
  if (change < 0) return `You're ${formatDuration(-change)} behind this point last week. ${change < -90 ? "A short session today is a good start" : "One longer session would close the gap"}.`;
  const [most] = skills
    .map(({ id, name }) => ({ name, more: total(ofSkill(week, id)) - total(ofSkill(before, id)) }))
    .sort((a, b) => b.more - a.more);
  return `You're ${formatDuration(change)} ahead of this point last week${skills.length > 1 && most.more > 0 && most.name.length <= 24 ? `, with ${most.name} up the most` : ""}.`;
}

/** About last week until there is practice in this one. Empty without any practice. */
function weekInWords({ skills, sessions }: Data, today: string): string {
  const past = sessions.filter((s) => s.practiced_on <= today);
  if (past.length === 0) return "";
  if (thisWeek(past, today).length > 0) return comparedToLast(skills, past, today);
  const [most] = bySkill(skills, lastWeek(past, today)).sort((a, b) => b.minutes - a.minutes);
  if (!most) return `You last practiced on ${shortDay(lastDay(past))}. A short session today is enough to start again.`;
  return `${most.skill.name} got the most time last week. A short session gets this week going.`;
}

function patternInWords(own: Session[], today: string): string {
  const inChart = between(own, addDays(today, 1 - TREND), today);
  if (inChart.length < ENOUGH) return "";
  const days = [...daysOf(inChart)].sort();
  const lately = days.filter((day) => day > addDays(today, -14)).length;
  const before = days.filter((day) => day > addDays(today, -28)).length - lately;
  if (lately >= 4 && lately >= before * 2) {
    return `You practiced on ${lately} of the last 14 days, up from ${before} in the 14 before. Short sessions will keep that going.`;
  }
  const longest = longestBreak(days, today);
  if (longest >= 14) return `You practice in bursts, with up to ${Math.floor(longest / 7)} weeks in between. One fixed day a week would bridge the gaps.`;
  const favorite = days.reduce<string[][]>((all, day) => (all[weekday(day)].push(day), all), Array.from({ length: 7 }, () => [])).sort((a, b) => b.length - a.length)[0];
  if (favorite.length >= 3 && favorite.length >= days.length * 0.4) {
    return `${weekdayName(favorite[0])} is your day: ${favorite.length} of your last ${days.length} practice days. A second fixed day would build on it.`;
  }
  const every = Math.round(daysBetween(days[0], today) / days.length);
  return `You practice ${every > 1 ? `about every ${every} days` : "almost every day"}, without long breaks. Try giving your next session one clear goal.`;
}

/** The most days between two days with practice, or since the last one. Needs the days in order. */
const longestBreak = (days: string[], today: string) => Math.max(0, ...days.map((day, i) => daysBetween(day, days[i + 1] ?? today)));

/** For a skill whose streak ends without practice today. */
export function nudgeFor(skill: Skill, own: Session[], today: string): string {
  const { status, current, longest } = streakFor(own, today);
  if (status !== "at-risk" || current < 2) return "";
  if (current === longest) return `Practice ${skill.name} today and ${current + 1} days in a row will be your new record.`;
  return `Practice ${skill.name} today to make it ${current + 1} days in a row.`;
}

function nudgeInWords(data: Data, today: string): string {
  const risky = atRisk(data, today);
  return risky ? nudgeFor(risky.skill, ofSkill(data.sessions, risky.skill.id), today) : "";
}

// the same for a week, so a question becomes something to notice while practicing
const QUESTIONS = ["What do you want to remember?", "What was harder than expected?", "What felt easier than before?", "What will you try next time?"];
const questionInWords = (skill: number, today: string) => QUESTIONS[(daysBetween("2024-01-01", mondayOf(today)) / 7 + skill) % QUESTIONS.length];

/** The app's own version. */
export const coachingFor = (data: Data, today: string): Coaching => ({
  week: weekInWords(data, today),
  nudge: nudgeInWords(data, today),
  patterns: Object.fromEntries(data.skills.map(({ id }) => [id, patternInWords(ofSkill(data.sessions, id), today)]).filter(([, pattern]) => pattern)),
  questions: Object.fromEntries(data.skills.map(({ id }, i) => [id, questionInWords(i, today)])),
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
    lastTwelveWeeks: byWeek(own, today).map((week) => formatDuration(week.minutes)), // the chart its pattern is shown with
    sessionsByWeekday: own.reduce<Record<string, number>>((all, { practiced_on }) => ({ ...all, [weekdayName(practiced_on)]: (all[weekdayName(practiced_on)] ?? 0) + 1 }), {}),
    longestBreakDays: longestBreak([...daysOf(own)].sort(), today),
    enoughForPattern: patternInWords(own, today) !== "",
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
