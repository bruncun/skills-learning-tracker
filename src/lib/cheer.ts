import type { Session, SessionInput, Skill } from "./data";
import { formatDuration } from "./duration";
import { monthAndYear, plural } from "./format";
import { firstDay, milestoneBetween, ofSkill, total } from "./stats";
import { streakFor } from "./streaks";

/** The message after a change. */
export type Cheer = {
  title: string;
  /** when a session made a streak longer */
  streak?: string;
  /** when it reached a number of hours */
  milestone?: string;
  /** to think about after the session */
  question?: string;
};

const historyOf = (own: Session[]) =>
  `That's ${plural(own.length, "session")} since ${monthAndYear(firstDay(own))}.`;

/** Compares the practice before and after a new session. `insight` is what AI wrote ahead about the skill's next milestone. */
export function cheerFor(input: SessionInput, skills: Skill[], before: Session[], today: string, insight?: string): Cheer {
  const skill = skills.find((s) => s.id === input.skill_id)?.name;
  const cheer: Cheer = { title: `Nice work! ${formatDuration(input.duration_minutes)} of ${skill} logged.` };
  const after = [...before, { ...input, id: "new", created_at: "" }];
  const [ownBefore, ownAfter] = [before, after].map((sessions) => ofSkill(sessions, input.skill_id));
  /** The new length, if it grew. */
  const grown = (from: Session[], to: Session[]) => {
    const days = streakFor(to, today).current;
    return days > streakFor(from, today).current ? days : 0;
  };

  const hours = milestoneBetween(total(ownBefore), total(ownAfter));
  if (hours) cheer.milestone = `You've reached ${hours} hours of ${skill}. ${insight ?? historyOf(ownAfter)}`;

  const overall = grown(before, after);
  if (overall) return { ...cheer, streak: overall === 1 ? "That's day one of your streak." : `${overall} days in a row.` };
  const forSkill = grown(ownBefore, ownAfter);
  return forSkill > 1 ? { ...cheer, streak: `${forSkill} days in a row for ${skill}.` } : cheer;
}
