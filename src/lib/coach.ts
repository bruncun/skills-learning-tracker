import type { Data, Session, Skill } from "./data";
import { addDays, daysBetween, mondayOf } from "./dates";
import { formatDuration } from "./duration";
import { longDay, plural, shortDay, weekdayName } from "./format";
import { DAYS, insightsFor } from "./insights";
import { milestoneBetween, thisWeek, total } from "./stats";
import { streakFor } from "./streaks";

// What a coach would say about someone's practice. The app writes a plain version of everything
// itself, so there is always something to read. AI gets the same facts and writes a better one.

/** `questions` by skill id: something to think about after practicing it. */
export type Coaching = { week: string; pattern: string; questions: Record<string, string> };

const SESSIONS = 60; // the newest; keeps a request small, whatever someone logs
const NOTE = 300; // characters of each note
const RESTING = 3; // days without a skill before it is worth a mention

const ofSkill = (sessions: Session[], skill: Skill) => sessions.filter((s) => s.skill_id === skill.id);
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

/** The streak that ends without practice today, or else a skill that has been left for a few days. */
function waiting(skills: Skill[], sessions: Session[], today: string) {
  const own = skills.map((skill) => ({ skill, sessions: ofSkill(sessions, skill), streak: streakFor(ofSkill(sessions, skill), today) }));
  const [risky] = own.filter(({ streak }) => streak.status === "at-risk" && streak.current > 1).sort((a, b) => b.streak.current - a.streak.current);
  if (risky) return `Your ${risky.streak.current}-day ${risky.skill.name} streak is at risk: you last practiced it yesterday.`;

  const recent = (list: Session[]) => list.filter((s) => s.practiced_on > addDays(today, -DAYS));
  const [left] = own
    .filter(({ sessions }) => recent(sessions).length > 1 && daysBetween(latest(sessions), today) >= RESTING)
    .sort((a, b) => total(recent(b.sessions)) - total(recent(a.sessions)));
  if (!left) return "";
  const last = latest(left.sessions);
  return `You haven't practiced ${left.skill.name} since ${daysBetween(last, today) < 7 ? weekdayName(last) : shortDay(last)}.`;
}

/** This week in a few sentences, or last week's until there is practice in this one. Empty without any practice. */
export function weekInWords({ skills, sessions }: Data, today: string): string {
  const past = sessions.filter((s) => s.practiced_on <= today);
  if (past.length === 0) return "";
  const monday = mondayOf(today);
  const week = thisWeek(past, today);
  const before = past.filter((s) => s.practiced_on < monday);
  const lastWeek = before.filter((s) => s.practiced_on >= addDays(monday, -7));
  if (week.length === 0 && lastWeek.length === 0) {
    return `You last practiced on ${shortDay(latest(past))}. A short session today is enough to start again.`;
  }
  const reached = skills
    .map((skill) => ({ skill, hours: milestoneBetween(total(ofSkill(before, skill)), total(ofSkill(past, skill))) ?? 0 }))
    .sort((a, b) => b.hours - a.hours)[0];
  return [
    week.length > 0 ? practiced(skills, week, "this week") : practiced(skills, lastWeek, "last week"),
    week.length > 0 && lastWeek.length > 0 && daysBetween(monday, today) < 2 && `Last week it was ${plural(daysIn(lastWeek), "day")}.`, // early on, this week says little
    reached.hours > 0 && `You also passed ${reached.hours} hours of ${reached.skill.name}.`,
    waiting(skills, past, today),
  ].filter(Boolean).join(" ");
}

/** The habit in the last four weeks and one thing to try, or empty while there is too little to go on. */
export function patternInWords({ skills, sessions }: Data, today: string): string {
  const insights = insightsFor(skills, sessions, today);
  if (!insights) return "";
  const { weekdays, strongest } = insights;
  const perDay = (days: typeof weekdays) => days.reduce((sum, d) => sum + d.days, 0) / days.length;
  const workdays = perDay(weekdays.slice(0, 5));
  const weekend = perDay(weekdays.slice(5));
  if (weekend > workdays * 1.5) return "You tend to practice more on weekends. Consider adding a short weekday session to build consistency.";
  if (workdays > weekend * 1.5) return "You tend to practice more during the week. A short weekend session would keep it going until Monday.";
  const never = weekdays.find((d) => d.days === 0);
  if (never) return `You haven't practiced on a ${never.name} in four weeks. If that isn't a day off, try 15 minutes.`;
  if (strongest) return `${strongest} is your strongest day. Consider saving your hardest practice for it.`;
  return "Your practice is spread evenly over the week. On a busy day, a short session keeps it that way.";
}

const QUESTIONS = [
  (name: string) => `What's one thing you learned in this ${name} session?`,
  (name: string) => `What felt easier in ${name} this time?`,
  (name: string) => `What do you want to work on in your next ${name} session?`,
  (name: string) => `What was the hardest part of this ${name} session?`,
];

/** A question to think about after a session. Another one each day, and the same one all day. */
export const questionAbout = ({ name }: Skill, today: string) => QUESTIONS[daysBetween("2024-01-01", today) % QUESTIONS.length](name);

/**
 * What AI gets to read, or null while there is too little practice. Holds the facts, and what
 * the person practiced and wrote, but nothing about who they are.
 */
export function describePractice(data: Data, today: string): string | null {
  const pattern = patternInWords(data, today);
  if (!pattern) return null;
  const recent = data.sessions.filter((s) => s.practiced_on > addDays(today, -DAYS) && s.practiced_on <= today);
  const skills = data.skills.filter((skill) => ofSkill(recent, skill).length > 0);
  return [
    `Today is ${longDay(today)}.`,
    "",
    "Facts:",
    weekInWords(data, today),
    pattern,
    ...skills.map((skill) => {
      const own = ofSkill(data.sessions, skill);
      const { current, longest } = streakFor(own, today);
      return `${skill.name}: ${formatDuration(total(own))} in total, streak now ${plural(current, "day")}, longest ${plural(longest, "day")}.`;
    }),
    "",
    "Sessions, newest first:",
    ...recent.slice(0, SESSIONS).map((s) => {
      const notes = s.notes?.replace(/\s+/g, " ").slice(0, NOTE);
      return `${longDay(s.practiced_on)}, ${skills.find((k) => k.id === s.skill_id)?.name}, ${s.duration_minutes} minutes${notes ? `: ${notes}` : ""}`;
    }),
  ].join("\n");
}
